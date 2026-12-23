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
  ownerPasswordKeep: 'Neues Passwort (leer lassen = unverändert)',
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
  yourName: 'Dein Name',
  phone: 'Handynummer',
  or: 'oder',
  optIn: 'Ja, ich möchte Angebote von diesem Shop erhalten (per E-Mail und in Google Wallet), Abmeldung jederzeit möglich',
  getCard: 'Stempelkarte holen',
  phoneTaken: 'Mit dieser Handynummer gibt es schon eine Karte, frag im Shop nach deiner Karte',
  emailTakenCustomer: 'Mit dieser E-Mail gibt es schon eine Karte, frag im Shop nach deiner Karte',
  invalidPhone: 'Diese Handynummer sieht nicht richtig aus',
  invalidEmail: 'Diese E-Mail-Adresse sieht nicht richtig aus',
  nameRequired: 'Bitte gib deinen Namen ein',
  emailRequired: 'Bitte gib deine E-Mail-Adresse ein',
  optInRequired: 'Bitte stimme zu, um deine Stempelkarte zu bekommen',
  haveCard: 'Schon eine Karte? Link per E-Mail neu schicken:',
  sendLink: 'Link schicken',
  linkSent: 'Falls es eine Karte mit dieser E-Mail gibt, ist der Link unterwegs',
  rewardReady: 'Prämie bereit, zeig diese Karte im Shop',
  rewardsEarned: 'Bisher eingelöste Prämien',
  showAtCounter: 'Zeig diesen Code an der Kasse',
  saveCardHint: 'Tipp: Füge diese Seite zum Home-Bildschirm hinzu oder setze ein Lesezeichen, damit du deine Karte immer findest',
  emailConfirmedMsg: 'Danke, deine E-Mail ist bestätigt',
  deleteCard: 'Meine Karte löschen',
  deleteConfirm: 'Karte und alle Stempel endgültig löschen?',
  cardDeleted: 'Deine Karte wurde gelöscht',
  notFound: 'Nicht gefunden',
  scan: 'Karte scannen',
  stopScan: 'Scannen beenden',
  cameraError: 'Kamera nicht verfügbar, bitte Kamerazugriff erlauben oder Suche benutzen',
  searchPlaceholder: 'Handynummer oder E-Mail suchen',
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
  offerSent: 'Angebot gesendet: {n} E-Mails werden verschickt',
  offerNote: 'Geht nur an Kunden, die Angeboten zugestimmt haben. Die Zahl zählt bestätigte E-Mails; Google Wallet und Handy-Mitteilungen kommen dazu. Bei vielen Empfängern werden E-Mails über mehrere Tage verteilt (max. 400 pro Tag)',
  sentOffers: 'Gesendete Angebote',
  phones: 'Handys',
  pushTurnOn: 'Angebote auf dieses Handy bekommen',
  pushOn: 'Angebote kommen auf dieses Handy',
  pushTurnOff: 'Ausschalten',
  pushBlocked: 'Mitteilungen sind in deinen Browser-Einstellungen blockiert.',
  pushIosHint: 'Angebote als Mitteilung? Tippe auf Teilen → „Zum Home-Bildschirm“ und öffne die Karte über das neue Symbol.',
  emails: 'E-Mails',
  stopOffers: 'Keine Angebote mehr erhalten',
  stopOffersConfirm: 'Möchtest du keine Angebote mehr von diesem Shop erhalten?',
  unsubscribed: 'Du erhältst keine Angebote mehr',
  addToWallet: 'Zu Google Wallet hinzufügen',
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
  ownerPasswordKeep: 'New password (leave empty to keep)',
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
  yourName: 'Your name',
  phone: 'Mobile number',
  or: 'or',
  optIn: 'Yes, I want offers from this shop (by email and in Google Wallet), I can unsubscribe at any time',
  getCard: 'Get stamp card',
  phoneTaken: 'There is already a card with this mobile number, ask at the shop for your card',
  emailTakenCustomer: 'There is already a card with this email, ask at the shop for your card',
  invalidPhone: "This mobile number doesn't look right",
  invalidEmail: "This email address doesn't look right",
  nameRequired: 'Please enter your name',
  emailRequired: 'Please enter your email address',
  optInRequired: 'Please agree to get your stamp card',
  haveCard: 'Already have a card? Send the link to your email again:',
  sendLink: 'Send link',
  linkSent: 'If there is a card with this email, the link is on its way',
  rewardReady: 'Reward ready, show this card at the shop',
  rewardsEarned: 'Rewards earned so far',
  showAtCounter: 'Show this code at the counter',
  saveCardHint: 'Tip: add this page to your home screen or bookmark it, so you can always find your card',
  emailConfirmedMsg: 'Thanks, your email is confirmed',
  deleteCard: 'Delete my card',
  deleteConfirm: 'Delete your card and all stamps for good?',
  cardDeleted: 'Your card has been deleted',
  notFound: 'Not found',
  scan: 'Scan card',
  stopScan: 'Stop scanning',
  cameraError: 'Camera not available, allow camera access or use search',
  searchPlaceholder: 'Search mobile number or email',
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
  offerSent: 'Offer sent: {n} emails are going out',
  offerNote: 'Only goes to customers who agreed to offers. The number counts confirmed emails; Google Wallet and phone notifications come on top. With many recipients, emails are spread over several days (max 400 a day)',
  sentOffers: 'Sent offers',
  phones: 'phones',
  pushTurnOn: 'Get offers on this phone',
  pushOn: 'Offers arrive on this phone',
  pushTurnOff: 'Turn off',
  pushBlocked: 'Notifications are blocked in your browser settings.',
  pushIosHint: 'Want offers as notifications? Tap Share → “Add to Home Screen”, then open your card from the new icon.',
  emails: 'emails',
  stopOffers: 'Stop getting offers',
  stopOffersConfirm: "Stop getting offers from this shop?",
  unsubscribed: "You won't get offers any more",
  addToWallet: 'Add to Google Wallet',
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

function getSnapshot(): Lang {
  const saved = localStorage.getItem('lang');
  if (saved === 'de' || saved === 'en') return saved;
  return navigator.language.startsWith('de') ? 'de' : 'en';
}

const getServerSnapshot = (): Lang => 'de';

function setLang(l: Lang) {
  localStorage.setItem('lang', l);
  listeners.forEach((f) => f());
}

export function useLang() {
  const lang = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return { lang, setLang };
}

export function useT() {
  const { lang } = useLang();
  return useCallback((key: Key) => dict[lang][key], [lang]);
}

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
