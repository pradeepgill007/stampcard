'use client';

import { useCallback, useEffect, useSyncExternalStore } from 'react';

export type Lang = 'de' | 'en';

const de = {
  appName: 'Stempelkarte',
  email: 'E-Mail',
  password: 'Passwort',
  login: 'Anmelden',
  logout: 'Abmelden',
  loginFailed: 'E-Mail oder Passwort falsch',
  tooManyAttempts: 'Zu viele Versuche, bitte in 15 Minuten erneut versuchen',
  somethingWrong: 'Etwas ist schiefgelaufen, bitte erneut versuchen',
  save: 'Speichern',
  cancel: 'Abbrechen',
  impressum: 'Impressum',
  privacy: 'Datenschutz',
  shops: 'Shops',
  newShop: 'Neuer Shop',
  editShop: 'Shop bearbeiten',
  shopName: 'Name',
  brandColor: 'Markenfarbe',
  slots: 'Anzahl Felder (das letzte ist die Prämie)',
  reward: 'Prämie',
  stampShape: 'Stempelform',
  circle: 'Kreis',
  rounded: 'Abgerundet',
  square: 'Quadrat',
  stampIcon: 'Stempel-Symbol',
  logoStamp: 'Logo als Stempel-Symbol verwenden',
  logoStampHint: 'Dafür zuerst unten ein Logo hochladen.',
  rewardIcon: 'Prämien-Symbol (auf dem letzten Feld)',
  noIcon: 'Kein Symbol',
  stampsLabel: 'STEMPEL',
  masterCards: 'Masterkarten',
  masterCard: 'Masterkarte',
  noTemplate: 'Keine (schlicht)',
  masterCardHint: 'Füllt Farbe und Symbole vor – danach frei änderbar.',
  drinks: 'Getränke',
  bakery: 'Bäckerei & Süßes',
  meals: 'Essen',
  beauty: 'Beauty',
  shopping: 'Shopping',
  fitness: 'Fitness',
  services: 'Dienstleistungen',
  fun: 'Freizeit & Spaß',
  ownerEmail: 'E-Mail des Inhabers',
  ownerPassword: 'Passwort des Inhabers',
  ownerPasswordKeep: 'Neues vorläufiges Passwort (leer lassen = unverändert)',
  logo: 'Logo (PNG, JPEG oder WebP, max. 200 KB)',
  logoTooBig: 'Logo ist zu groß (max. 200 KB)',
  emailTaken: 'Diese E-Mail wird schon von einem anderen Shop verwendet',
  checkInput: 'Bitte Eingaben prüfen',
  joinQr: 'Beitritts-QR',
  info: 'Info',
  edit: 'Bearbeiten',
  print: 'Drucken',
  back: 'Zurück',
  saved: 'Gespeichert',
  yourName: 'Name (optional)',
  phone: 'Handynummer',
  or: 'oder',
  optIn: 'Ja, ich möchte Angebote von diesem Shop erhalten (als Handy-Mitteilung und in Google Wallet), Abmeldung jederzeit möglich',
  getCard: 'Stempelkarte holen',
  phoneTaken: 'Mit dieser Handynummer gibt es schon eine Karte, frag im Shop nach deiner Karte',
  emailTakenCustomer: 'Mit dieser E-Mail gibt es schon eine Karte, frag im Shop nach deiner Karte',
  invalidPhone: 'Diese Handynummer sieht nicht richtig aus',
  invalidEmail: 'Diese E-Mail-Adresse sieht nicht richtig aus',
  emailRequired: 'Bitte gib deine E-Mail-Adresse ein',
  optInRequired: 'Bitte stimme zu, um deine Stempelkarte zu bekommen',
  haveCard: 'Schon eine Karte? Link per E-Mail neu schicken:',
  sendLink: 'Link schicken',
  linkSent: 'Falls es eine Karte mit dieser E-Mail gibt, ist der Link unterwegs',
  rewardReady: 'Prämie bereit, zeig diese Karte im Shop',
  rewardsEarned: 'Bisher eingelöste Prämien',
  showAtCounter: 'Zeig diesen Code an der Kasse',
  saveCardHint: 'Tipp: Füge diese Seite zum Home-Bildschirm hinzu oder setze ein Lesezeichen, damit du deine Karte immer findest',
  deleteCard: 'Meine Karte löschen',
  deleteConfirm: 'Karte und alle Stempel endgültig löschen?',
  cardDeleted: 'Deine Karte wurde gelöscht',
  notFound: 'Nicht gefunden',
  scan: 'Karte scannen',
  stopScan: 'Scannen beenden',
  cameraError: 'Kamera nicht verfügbar, bitte Kamerazugriff erlauben oder Suche benutzen',
  searchPlaceholder: 'Kartennr., Handy oder E-Mail',
  search: 'Suchen',
  noResults: 'Keine Karte gefunden',
  cardNotFound: 'Diese Karte gehört nicht zu deinem Shop',
  addStamp: 'Stempel geben',
  giveReward: 'Prämie übergeben und Karte zurücksetzen',
  undo: 'Rückgängig',
  undone: 'Rückgängig gemacht',
  stampAdded: 'Stempel gegeben',
  rewardGiven: 'Prämie übergeben, Karte startet neu',
  tooSoon: 'Gerade gestempelt, nächster Stempel in {n} Sek. möglich',
  showLinkHint: 'Kunde scannt diesen Code mit der Handykamera, um seine Karte wieder zu öffnen',
  customers: 'Kunden',
  addCustomer: 'Kunde hinzufügen',
  offers: 'Angebote',
  stampScreen: 'Stempeln',
  lastVisit: 'Letzter Besuch',
  never: 'nie',
  allCustomers: 'Alle',
  inactive30: 'Seit 30+ Tagen nicht da',
  statsMonth: 'Diesen Monat',
  statStamps: 'Stempel',
  statRewards: 'Prämien',
  statNew: 'neue Kunden',
  history: 'Verlauf',
  evStamp: 'Stempel',
  evReward: 'Prämie übergeben',
  evCarryover: 'Papierkarte übernommen',
  evUndone: 'rückgängig gemacht',
  newOffer: 'Neues Angebot',
  offerMessage: 'Nachricht',
  audience: 'An wen?',
  audienceAll: 'Alle Kunden mit Einwilligung ({n})',
  audienceInactive: 'Nur wer seit 30+ Tagen nicht da war ({n})',
  sendOffer: 'Angebot senden',
  offerSent: 'Angebot gesendet: {n}',
  sentOffers: 'Gesendete Angebote',
  pushTurnOn: 'Angebote auf dieses Handy bekommen',
  pushBlocked: 'Mitteilungen sind in deinen Browser-Einstellungen blockiert.',
  pushIosHint: 'Angebote als Mitteilung? Tippe auf Teilen → „Zum Home-Bildschirm“ und öffne die Karte über das neue Symbol.',
  stopOffers: 'Keine Angebote mehr erhalten',
  stopOffersConfirm: 'Möchtest du keine Angebote mehr von diesem Shop erhalten?',
  unsubscribed: 'Du erhältst keine Angebote mehr',
  addToWallet: 'Zu Google Wallet hinzufügen',
  getMyCard: 'Meine Karte holen',
  createAccount: 'Konto erstellen',
  termsLine: 'Wenn du fortfährst, akzeptierst du die {terms}. Siehe auch unsere {privacy}.',
  termsLink: 'Nutzungsbedingungen',
  privacyLink: 'Datenschutzerklärung',
  cardNumber: 'Kartennummer',
  card: 'Karte',
  addPhone: 'Handynummer hinzufügen (optional)',
  phoneAdded: 'Handynummer gespeichert',
  scanForReward: 'Prämie bereit. Scanne die Karte des Kunden, um sie zu übergeben.',
  settings: 'Einstellungen',
  changePassword: 'Passwort ändern',
  chooseOwnPassword: 'Du hast dich mit einem vorläufigen Passwort angemeldet. Bitte wähle jetzt dein eigenes.',
  currentPassword: 'Aktuelles Passwort',
  newPassword: 'Neues Passwort (mindestens 8 Zeichen)',
  repeatPassword: 'Neues Passwort wiederholen',
  passwordsDiffer: 'Die beiden neuen Passwörter sind nicht gleich',
  passwordTooShort: 'Das neue Passwort braucht mindestens 8 Zeichen',
  wrongPassword: 'Das aktuelle Passwort ist falsch',
  samePassword: 'Bitte wähle ein anderes Passwort als bisher',
  passwordChanged: 'Passwort geändert. Andere Geräte wurden abgemeldet.',
  viewOnlyBanner: 'Nur ansehen: So sieht der Inhaber die App. Ändern ist hier nicht möglich.',
  endView: 'Ansicht beenden',
  support: 'Support',
  findCustomer: 'Kunde suchen',
  searchHint: 'Bitte mindestens 3 Zeichen eingeben',
  shopSettings: 'Einstellungen des Shops',
  unusualActivity: 'Ungewöhnliche Aktivität',
  unusualNone: 'Nichts Auffälliges in den letzten 30 Tagen',
  unusualEntry: '{n} Stempel innerhalb von 10 Minuten, {date}',
  ownerAccess: 'Zugang des Inhabers',
  viewAsOwner: 'App des Inhabers ansehen',
  resetPassword: 'Passwort zurücksetzen',
  resetConfirm: 'Passwort von {name} wirklich zurücksetzen? Das alte Passwort gilt dann nicht mehr, und alle Geräte des Shops werden abgemeldet.',
  temporaryPassword: 'Vorläufiges Passwort',
  temporaryPasswordHint: 'Gib es dem Inhaber selbst weiter. Es wird nur jetzt angezeigt. Beim ersten Anmelden muss er ein eigenes wählen.',
  correctStamps: 'Stempel korrigieren',
  correctConfirm: 'Stempel wirklich von {from} auf {to} ändern?',
  cardLink: 'Link zur Karte',
  copyLink: 'Link kopieren',
  copied: 'Kopiert',
  resendLink: 'Link per E-Mail schicken',
  resendConfirm: 'Link zur Karte wirklich an {email} schicken?',
  resent: 'E-Mail ist unterwegs',
  resendNoEmail: 'Keine E-Mail hinterlegt. Kopiere den Link und gib ihn selbst weiter.',
  mergeCards: 'Doppelte Karte zusammenführen',
  mergeHint: 'Suche die zweite Karte desselben Kunden. Ihre Stempel, Besuche und Prämien kommen auf diese Karte, danach wird sie gelöscht.',
  merge: 'Zusammenführen',
  mergeConfirm: '{other} wirklich mit {name} zusammenführen? Danach hat {name} {n} Stempel. {other} wird gelöscht, Link und QR-Code davon funktionieren nicht mehr. Das lässt sich nicht rückgängig machen.',
  mergeLost: 'Achtung: Mehr als {max} Stempel passen nicht auf die Karte, {lost} gehen verloren.',
  merged: 'Karten zusammengeführt',
  deleteCustomer: 'Kundendaten löschen',
  deleteCustomerConfirm: 'Alle Daten von {name} bei diesem Shop endgültig löschen? Karte, Stempel und Verlauf sind dann weg. Das lässt sich nicht rückgängig machen.',
  customerDeleted: 'Kundendaten gelöscht',
};

const en: typeof de = {
  appName: 'Stamp card',
  email: 'Email',
  password: 'Password',
  login: 'Log in',
  logout: 'Log out',
  loginFailed: 'Wrong email or password',
  tooManyAttempts: 'Too many attempts, please try again in 15 minutes',
  somethingWrong: 'Something went wrong, please try again',
  save: 'Save',
  cancel: 'Cancel',
  impressum: 'Legal notice',
  privacy: 'Privacy',
  shops: 'Shops',
  newShop: 'New shop',
  editShop: 'Edit shop',
  shopName: 'Name',
  brandColor: 'Brand colour',
  slots: 'Number of slots (last one is the reward)',
  reward: 'Reward',
  stampShape: 'Stamp shape',
  circle: 'Circle',
  rounded: 'Rounded',
  square: 'Square',
  stampIcon: 'Stamp icon',
  logoStamp: 'Use logo as stamp icon',
  logoStampHint: 'Upload a logo below first.',
  rewardIcon: 'Reward icon (on the last slot)',
  noIcon: 'No icon',
  stampsLabel: 'STAMPS',
  masterCards: 'Master cards',
  masterCard: 'Master card',
  noTemplate: 'None (plain)',
  masterCardHint: 'Fills in colour and icons. You can change them afterwards.',
  drinks: 'Drinks',
  bakery: 'Bakery & sweets',
  meals: 'Meals',
  beauty: 'Beauty',
  shopping: 'Shopping',
  fitness: 'Fitness',
  services: 'Services',
  fun: 'Fun & leisure',
  ownerEmail: 'Owner email',
  ownerPassword: 'Owner password',
  ownerPasswordKeep: 'New temporary password (leave empty to keep)',
  logo: 'Logo (PNG, JPEG or WebP, max 200 KB)',
  logoTooBig: 'Logo is too big (max 200 KB)',
  emailTaken: 'This email is already used by another shop',
  checkInput: 'Please check your input',
  joinQr: 'Join QR',
  info: 'Info',
  edit: 'Edit',
  print: 'Print',
  back: 'Back',
  saved: 'Saved',
  yourName: 'Name (optional)',
  phone: 'Mobile number',
  or: 'or',
  optIn: 'Yes, I want offers from this shop (as phone notifications and in Google Wallet), I can unsubscribe at any time',
  getCard: 'Get stamp card',
  phoneTaken: 'There is already a card with this mobile number, ask at the shop for your card',
  emailTakenCustomer: 'There is already a card with this email, ask at the shop for your card',
  invalidPhone: "This mobile number doesn't look right",
  invalidEmail: "This email address doesn't look right",
  emailRequired: 'Please enter your email address',
  optInRequired: 'Please agree to get your stamp card',
  haveCard: 'Already have a card? Send the link to your email again:',
  sendLink: 'Send link',
  linkSent: 'If there is a card with this email, the link is on its way',
  rewardReady: 'Reward ready, show this card at the shop',
  rewardsEarned: 'Rewards earned so far',
  showAtCounter: 'Show this code at the counter',
  saveCardHint: 'Tip: add this page to your home screen or bookmark it, so you can always find your card',
  deleteCard: 'Delete my card',
  deleteConfirm: 'Delete your card and all stamps for good?',
  cardDeleted: 'Your card has been deleted',
  notFound: 'Not found',
  scan: 'Scan card',
  stopScan: 'Stop scanning',
  cameraError: 'Camera not available, allow camera access or use search',
  searchPlaceholder: 'Card no., mobile or email',
  search: 'Search',
  noResults: 'No card found',
  cardNotFound: "This card doesn't belong to your shop",
  addStamp: 'Add stamp',
  giveReward: 'Give reward and reset the card',
  undo: 'Undo',
  undone: 'Undone',
  stampAdded: 'Stamp added',
  rewardGiven: 'Reward given, card starts again',
  tooSoon: 'Just stamped, next stamp possible in {n} sec',
  showLinkHint: 'The customer scans this with their phone camera to reopen their card',
  customers: 'Customers',
  addCustomer: 'Add customer',
  offers: 'Offers',
  stampScreen: 'Stamp',
  lastVisit: 'Last visit',
  never: 'never',
  allCustomers: 'All',
  inactive30: 'Not seen for 30+ days',
  statsMonth: 'This month',
  statStamps: 'stamps',
  statRewards: 'rewards',
  statNew: 'new customers',
  history: 'History',
  evStamp: 'Stamp',
  evReward: 'Reward given',
  evCarryover: 'Paper card carried over',
  evUndone: 'undone',
  newOffer: 'New offer',
  offerMessage: 'Message',
  audience: 'Who gets it?',
  audienceAll: 'All customers who agreed ({n})',
  audienceInactive: 'Only those not seen for 30+ days ({n})',
  sendOffer: 'Send offer',
  offerSent: 'Offer sent: {n}',
  sentOffers: 'Sent offers',
  pushTurnOn: 'Get offers on this phone',
  pushBlocked: 'Notifications are blocked in your browser settings.',
  pushIosHint: 'Want offers as notifications? Tap Share → “Add to Home Screen”, then open your card from the new icon.',
  stopOffers: 'Stop getting offers',
  stopOffersConfirm: "Stop getting offers from this shop?",
  unsubscribed: "You won't get offers any more",
  addToWallet: 'Add to Google Wallet',
  getMyCard: 'Get my card',
  createAccount: 'Create account',
  termsLine: 'By continuing you accept the {terms}. See also our {privacy}.',
  termsLink: 'terms',
  privacyLink: 'privacy policy',
  cardNumber: 'Card number',
  card: 'Card',
  addPhone: 'Add phone number (optional)',
  phoneAdded: 'Mobile number saved',
  scanForReward: "Reward ready. Scan the customer's card to give it.",
  settings: 'Settings',
  changePassword: 'Change password',
  chooseOwnPassword: 'You logged in with a temporary password. Please choose your own now.',
  currentPassword: 'Current password',
  newPassword: 'New password (at least 8 characters)',
  repeatPassword: 'Repeat new password',
  passwordsDiffer: 'The two new passwords are not the same',
  passwordTooShort: 'The new password needs at least 8 characters',
  wrongPassword: 'The current password is wrong',
  samePassword: 'Please choose a different password than before',
  passwordChanged: 'Password changed. Other devices were logged out.',
  viewOnlyBanner: 'View only: this is how the owner sees the app. You can’t change anything here.',
  endView: 'End view',
  support: 'Support',
  findCustomer: 'Find a customer',
  searchHint: 'Please enter at least 3 characters',
  shopSettings: 'Shop settings',
  unusualActivity: 'Unusual activity',
  unusualNone: 'Nothing unusual in the last 30 days',
  unusualEntry: '{n} stamps within 10 minutes, {date}',
  ownerAccess: 'Owner access',
  viewAsOwner: "See the owner's app",
  resetPassword: 'Reset password',
  resetConfirm: 'Really reset the password of {name}? The old password stops working and all devices of the shop are logged out.',
  temporaryPassword: 'Temporary password',
  temporaryPasswordHint: 'Pass it on to the owner yourself. It is only shown now. At the first login they have to choose their own.',
  correctStamps: 'Correct stamps',
  correctConfirm: 'Really change the stamps from {from} to {to}?',
  cardLink: 'Card link',
  copyLink: 'Copy link',
  copied: 'Copied',
  resendLink: 'Send link by email',
  resendConfirm: 'Really send the card link to {email}?',
  resent: 'Email is on its way',
  resendNoEmail: 'No email on file. Copy the link and pass it on yourself.',
  mergeCards: 'Merge a duplicate card',
  mergeHint: 'Search for the second card of the same customer. Its stamps, visits and rewards move to this card, then it is deleted.',
  merge: 'Merge',
  mergeConfirm: 'Really merge {other} into {name}? {name} will then have {n} stamps. {other} is deleted, and its link and QR code stop working. This cannot be undone.',
  mergeLost: 'Note: a card holds at most {max} stamps, so {lost} will be lost.',
  merged: 'Cards merged',
  deleteCustomer: 'Delete customer data',
  deleteCustomerConfirm: 'Delete all data of {name} at this shop for good? The card, stamps and history will be gone. This cannot be undone.',
  customerDeleted: 'Customer data deleted',
};

const dict = { de, en };
export type Key = keyof typeof de;

// The language lives in localStorage. useSyncExternalStore renders the server
// value ('de') while hydrating, then switches to the saved one, so server HTML
// and the first client render always match.
const listeners = new Set<() => void>();

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  window.addEventListener('storage', onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener('storage', onChange);
  };
}

function savedLang(): Lang | null {
  const saved = localStorage.getItem('lang');
  return saved === 'de' || saved === 'en' ? saved : null;
}

const getSnapshot = (): Lang =>
  savedLang() ?? (navigator.language.startsWith('de') ? 'de' : 'en');

const getGermanFirst = (): Lang => savedLang() ?? 'de';

const getServerSnapshot = (): Lang => 'de';

function setLang(l: Lang) {
  localStorage.setItem('lang', l);
  listeners.forEach((f) => f());
}

/** Without a saved choice the browser's language counts, or German with `germanFirst` (homepage). */
export function useLang({ germanFirst = false } = {}) {
  const lang = useSyncExternalStore(
    subscribe,
    germanFirst ? getGermanFirst : getSnapshot,
    getServerSnapshot,
  );
  return { lang, setLang };
}

export function useT() {
  const { lang } = useLang();
  return useCallback((key: Key) => dict[lang][key], [lang]);
}

/** fill('{n} stamps', { n: 3 }) → '3 stamps' */
export const fill = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (all, key: string) => String(values[key] ?? all));

/** Keeps <html lang> in step with the chosen language. */
export function LangProvider({ children }: { children: React.ReactNode }) {
  const { lang } = useLang();
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  return children;
}

export function LangSwitch({ onChange }: { onChange?: (l: Lang) => void }) {
  const { lang, setLang } = useLang();
  return (
    <div className="flex gap-1 text-sm">
      {(['de', 'en'] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => {
            setLang(l);
            onChange?.(l);
          }}
          aria-pressed={lang === l}
          className={`rounded px-2 py-1 uppercase ${lang === l ? 'bg-primary text-white' : 'text-zinc-600'}`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
