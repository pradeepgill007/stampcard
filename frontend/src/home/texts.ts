import { PRICE_EUR, VAT } from '@/lib/company';
import type { Lang } from '@/lib/i18n';

// Every word of the homepage, except for the example shops (shops.ts) and the business facts (lib/company.ts).

/** Keeps "QR-Code" on one line. */
const QR = 'QR\u2060-\u2060Code';
const perMonth = (words: string, vat: string) => (vat ? `${words},\n${vat}` : words);

const de = {
  language: 'Sprache',
  login: 'Anmelden',
  nav: { steps: 'So geht’s', shops: 'Beispiele', price: 'Preis', faq: 'Fragen' },
  examples: 'Beispiele, keine echten Läden.',
  tapToStamp: 'Tippen zum Stempeln',
  hero: { first: 'Zettel weg.', second: 'Kunden da.', bang: 'Zack!', paperCard: 'Treuekarte' },
  steps: {
    title: 'In drei Schritten startklar',
    list: [
      {
        title: 'Laden anmelden',
        text: 'Schreib uns auf WhatsApp, wie dein Laden heißt. Wir richten deine Karte mit deinen Farben und deiner Prämie ein.',
      },
      {
        title: 'Code aufstellen',
        text: `Stell den ${QR} auf die Theke. Deine Kunden scannen ihn, und die Karte ist auf dem Handy. Ganz ohne App.`,
      },
      {
        title: 'Stempeln',
        text: 'Beim Bezahlen scannst du die Karte mit deinem Handy. Ist sie voll, gibt es die Prämie.',
      },
    ],
  },
  toys: { title: 'Was verkaufst du?', hint: 'Tipp auf ein Teil oder wirf es', mix: 'Neu mischen' },
  path: { title: 'Passt zu jedem Laden' },
  shopPhone: { title: 'Tipp auf einen Laden', back: 'Zurück' },
  bubbles: { first: 'Kundentreue,', second: 'ganz leicht.', hint: 'Lass eine Seifenblase platzen' },
  wallet: { title: 'Immer dabei.\nNie verloren.', yourCards: 'Deine Karten' },
  maker: {
    title: 'Mach deine eigene',
    name: 'Name deines Ladens',
    sampleName: 'Dein Laden',
    color: 'Farbe',
    colors: ['Grün', 'Orange', 'Blau', 'Pink', 'Türkis', 'Rot', 'Beere', 'Lila'],
    stamp: 'Stempel',
    goal: 'Stempel bis zur Prämie',
    fewer: 'Weniger',
    more: 'Mehr',
    left: 'Noch {n} bis zum Geschenk',
    full: 'Karte voll! Zeit für ein Geschenk.',
  },
  price: {
    title: 'Ein Preis für deinen Laden',
    amount: `${PRICE_EUR} €`,
    per: perMonth('pro Monat und Laden', VAT.de),
    free: 'Der erste Monat ist kostenlos.',
    includes: [
      'Eigene Karte mit Name, Logo und Farben',
      `${QR} zum Ausdrucken`,
      'Stempeln mit deinem Handy',
      'Kundenliste mit letztem Besuch',
      'Angebote direkt aufs Handy',
    ],
  },
  faq: {
    title: 'Kurz gefragt',
    list: [
      {
        question: 'Brauchen meine Kunden eine App?',
        answer: `Nein. Sie scannen den ${QR} mit der Handykamera, und die Karte öffnet sich. Wer mag, legt sie in die Google Wallet.`,
      },
      {
        question: 'Kann sich jemand selbst Stempel geben?',
        answer: 'Nein. Stempel gibt es nur, wenn du die Karte mit deinem Handy scannst.',
      },
      {
        question: 'Was brauche ich dafür?',
        answer: `Dein Handy und den ausgedruckten ${QR} auf der Theke.`,
      },
      {
        question: 'Kann ich Kunden zurückholen?',
        answer:
          'Ja. Du siehst, wer seit 30 Tagen nicht da war, und schickst ein Angebot aufs Handy. Es geht nur an Kunden, die zugestimmt haben.',
      },
    ],
  },
  contact: {
    title: 'Wie heißt dein Laden?',
    text: 'Schreib uns den Namen. Wir richten deine Karte ein.',
    button: 'Auf WhatsApp schreiben',
    noNumber: 'WhatsApp-Nummer folgt',
  },
  /** On the screens of the drawn phones. */
  screen: {
    ask: ['Hallo, ich möchte eine', 'Stempelkarte für meinen Laden.'],
    reply: ['Gern! Wie heißt dein Laden?'],
    welcome: 'Deine Stempelkarte',
    getCard: 'Karte holen',
    scan: 'Karte scannen',
    giveStamp: 'Stempel geben',
    cardNumber: 'Karte 965 555',
    showCode: 'Zeig diesen Code an der Kasse',
    full: 'Karte voll!',
    won: 'Dein nächster Kaffee ist gratis.',
  },
};

export type Texts = typeof de;

const en: Texts = {
  language: 'Language',
  login: 'Log in',
  nav: { steps: 'How it works', shops: 'Examples', price: 'Price', faq: 'Questions' },
  examples: 'Examples, not real shops.',
  tapToStamp: 'Tap to stamp',
  hero: { first: 'Paper out.', second: 'Regulars in.', bang: 'Pow!', paperCard: 'Loyalty card' },
  steps: {
    title: 'Ready in three steps',
    list: [
      {
        title: 'Sign up your shop',
        text: 'Message us on WhatsApp with your shop’s name. We set up your card with your colours and your reward.',
      },
      {
        title: 'Put up the code',
        text: 'Place the QR code on your counter. Customers scan it and the card is on their phone. No app needed.',
      },
      {
        title: 'Stamp',
        text: 'When they pay, you scan the card with your phone. Once it’s full, they get the reward.',
      },
    ],
  },
  toys: { title: 'What do you sell?', hint: 'Tap a thing or toss it', mix: 'Mix again' },
  path: { title: 'Fits every kind of shop' },
  shopPhone: { title: 'Tap on a shop', back: 'Back' },
  bubbles: { first: 'Loyalty,', second: 'made light.', hint: 'Pop a soap bubble' },
  wallet: { title: 'Always there.\nNever lost.', yourCards: 'Your cards' },
  maker: {
    title: 'Make your own',
    name: 'Your shop’s name',
    sampleName: 'Your shop',
    color: 'Colour',
    colors: ['Green', 'Orange', 'Blue', 'Pink', 'Turquoise', 'Red', 'Berry', 'Purple'],
    stamp: 'Stamp',
    goal: 'Stamps until the reward',
    fewer: 'Less',
    more: 'More',
    left: '{n} more until the gift',
    full: 'Card full! Time for a gift.',
  },
  price: {
    title: 'One price for your shop',
    amount: `€${PRICE_EUR}`,
    per: perMonth('a month per shop', VAT.en),
    free: 'The first month is free.',
    includes: [
      'Your own card with name, logo and colours',
      'QR code to print',
      'Stamp with your own phone',
      'Customer list with last visits',
      'Offers straight to their phone',
    ],
  },
  faq: {
    title: 'Quick questions',
    list: [
      {
        question: 'Do my customers need an app?',
        answer:
          'No. They scan the QR code with their phone camera and the card opens. If they like, they can keep it in Google Wallet.',
      },
      {
        question: 'Can people give themselves stamps?',
        answer: 'No. A stamp is only added when you scan the card with your phone.',
      },
      {
        question: 'What do I need?',
        answer: 'Your phone and the printed QR code on your counter.',
      },
      {
        question: 'Can I win customers back?',
        answer:
          'Yes. You see who hasn’t been in for 30 days and send an offer to their phone. It only goes to customers who agreed.',
      },
    ],
  },
  contact: {
    title: 'What’s your shop called?',
    text: 'Send us the name. We’ll set up your card.',
    button: 'Message us on WhatsApp',
    noNumber: 'WhatsApp number to follow',
  },
  screen: {
    ask: ['Hi, I’d like a stamp card', 'for my shop.'],
    reply: ['Sure! What’s it called?'],
    welcome: 'Your stamp card',
    getCard: 'Get my card',
    scan: 'Scan a card',
    giveStamp: 'Add stamp',
    cardNumber: 'Card 965 555',
    showCode: 'Show this code at the counter',
    full: 'Card full!',
    won: 'Your next coffee is free.',
  },
};

export const TEXTS: Record<Lang, Texts> = { de, en };
