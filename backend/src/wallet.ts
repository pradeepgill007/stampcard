import { Logger } from '@nestjs/common';
import { createSign } from 'node:crypto';
import { formatCardNumber } from './card-number.js';
import { appUrl } from './mail.js';
import { stampsNeeded, type Card, type Shop } from './models.js';
import { lookOf, stripVersion } from './templates.js';

/**
 * Google Wallet loyalty passes: one class per shop, one object per card.
 * Needs GOOGLE_WALLET_ISSUER_ID and GOOGLE_WALLET_SA_JSON (the service
 * account key JSON). Without them, wallet features are simply off.
 */
const API = 'https://walletobjects.googleapis.com/walletobjects/v1';
const log = new Logger('Wallet');

const issuerId = process.env.GOOGLE_WALLET_ISSUER_ID;
const sa = process.env.GOOGLE_WALLET_SA_JSON
  ? (JSON.parse(process.env.GOOGLE_WALLET_SA_JSON) as {
      client_email: string;
      private_key: string;
    })
  : null;

export const walletEnabled = !!(issuerId && sa);
/** Google needs a logo for the pass, so shops without one get no wallet button. */
export const walletAvailable = (shop: Shop) => walletEnabled && !!shop.logo?.data;

const b64url = (v: object) => Buffer.from(JSON.stringify(v)).toString('base64url');

function signJwt(claims: object): string {
  const unsigned = `${b64url({ alg: 'RS256', typ: 'JWT' })}.${b64url(claims)}`;
  const sig = createSign('RSA-SHA256').update(unsigned).sign(sa!.private_key);
  return `${unsigned}.${sig.toString('base64url')}`;
}

let token: { value: string; until: number } | undefined;
async function accessToken(): Promise<string> {
  if (token && token.until > Date.now()) return token.value;
  const now = Math.floor(Date.now() / 1000);
  const assertion = signJwt({
    iss: sa!.client_email,
    scope: 'https://www.googleapis.com/auth/wallet_object.issuer',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  });
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });
  if (!res.ok) throw new Error(`Wallet token ${res.status}: ${await res.text()}`);
  const json = (await res.json()) as { access_token: string; expires_in: number };
  token = { value: json.access_token, until: Date.now() + (json.expires_in - 300) * 1000 };
  return token.value;
}

async function call(method: string, path: string, body?: object) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      authorization: `Bearer ${await accessToken()}`,
      'content-type': 'application/json',
    },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, text: await res.text() };
}

/** Insert, or patch when it already exists. */
async function upsert(kind: 'loyaltyClass' | 'loyaltyObject', resource: { id: string }) {
  let r = await call('POST', `/${kind}`, resource);
  if (r.status === 409) r = await call('PATCH', `/${kind}/${resource.id}`, resource);
  if (r.status >= 300) throw new Error(`Wallet ${kind} ${r.status}: ${r.text}`);
}

const classId = (shop: Shop) => `${issuerId}.shop_${shop._id.toString()}`;
const objectId = (card: Card) => `${issuerId}.card_${card._id.toString()}`;

function classResource(shop: Shop) {
  return {
    id: classId(shop),
    issuerName: shop.name,
    programName: shop.name,
    programLogo: {
      sourceUri: { uri: appUrl(`/api/shops/${shop._id.toString()}/logo`) },
    },
    hexBackgroundColor: lookOf(shop).body, // same as the web card
    reviewStatus: 'UNDER_REVIEW',
    countryCode: 'DE',
  };
}

function objectResource(card: Card, shop: Shop) {
  const de = card.lang === 'de';
  const needed = stampsNeeded(shop);
  const stamps = Math.min(card.stamps, needed);
  return {
    id: objectId(card),
    classId: classId(shop),
    state: 'ACTIVE',
    accountName: card.name ?? undefined,
    loyaltyPoints: {
      label: de ? 'Stempel' : 'Stamps',
      balance: { string: `${stamps}/${needed}` },
    },
    barcode: {
      type: 'QR_CODE',
      value: card.scanCode,
      alternateText: card.number ? formatCardNumber(card.number) : undefined, // shown under the QR
    },
    // Same strip image as the web card; a new URL per stamp count, so Google refetches.
    heroImage: {
      sourceUri: {
        uri: appUrl(`/api/shops/${shop._id.toString()}/strip/${stamps}.png?v=${stripVersion(shop)}`),
      },
    },
    textModulesData: [
      {
        id: 'reward',
        header: de ? 'Prämie' : 'Reward',
        body:
          card.stamps >= needed
            ? `🎁 ${de ? 'Bereit!' : 'Ready!'} ${shop.reward}`
            : shop.reward,
      },
    ],
    linksModuleData: {
      uris: [
        {
          uri: appUrl(`/card/${card.token}`),
          description: de ? 'Meine Stempelkarte' : 'My stamp card',
        },
      ],
    },
  };
}

/** Creates/refreshes the pass and returns the "Add to Google Wallet" link. */
export async function saveUrl(card: Card, shop: Shop): Promise<string> {
  await upsert('loyaltyClass', classResource(shop));
  await upsert('loyaltyObject', objectResource(card, shop));
  const jwt = signJwt({
    iss: sa!.client_email,
    aud: 'google',
    typ: 'savetowallet',
    iat: Math.floor(Date.now() / 1000),
    origins: [new URL(appUrl('/')).host],
    // The object already exists, so the link only names it (keeps the URL short).
    payload: { loyaltyObjects: [{ id: objectId(card), classId: classId(shop) }] },
  });
  return `https://pay.google.com/gp/v/save/${jwt}`;
}

/** Fire-and-forget helpers: a Wallet hiccup must never block stamping. */
function background(what: string, work: () => Promise<unknown>) {
  if (!walletEnabled) return;
  work().catch((e: unknown) => log.error(`${what}: ${String(e)}`));
}

export function syncShop(shop: Shop) {
  background('syncShop', () => upsert('loyaltyClass', classResource(shop)));
}

export function syncCard(card: Card, shop: Shop) {
  if (!card.walletAt) return;
  background('syncCard', async () => {
    const r = await call('PATCH', `/loyaltyObject/${objectId(card)}`, objectResource(card, shop));
    if (r.status >= 300 && r.status !== 404) throw new Error(`${r.status}: ${r.text}`);
  });
}

export function deactivateCard(card: Card) {
  if (!card.walletAt) return;
  background('deactivateCard', () =>
    call('PATCH', `/loyaltyObject/${objectId(card)}`, {
      state: 'INACTIVE',
      // Google can't delete a pass, so at least take the customer's name off it.
      ...(card.name ? { accountName: '-' } : {}),
    }),
  );
}

/**
 * Shows an offer on the pass. notify=false shows it without a phone notification.
 * A pass holds at most 10 messages; when full, old ones are cleared and it retries.
 */
export async function sendMessage(card: Card, header: string, body: string, notify: boolean) {
  const message = {
    message: {
      id: `offer_${Date.now()}`,
      header,
      body,
      messageType: notify ? 'TEXT_AND_NOTIFY' : 'TEXT',
    },
  };
  const path = `/loyaltyObject/${objectId(card)}/addMessage`;
  let r = await call('POST', path, message);
  if (r.status === 400) {
    await call('PATCH', `/loyaltyObject/${objectId(card)}`, { messages: [] });
    r = await call('POST', path, message);
  }
  if (r.status >= 300) throw new Error(`addMessage ${r.status}: ${r.text}`);
}
