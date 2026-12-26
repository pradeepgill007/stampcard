/** Example shops, all made up: the 3D model, its picture, the shop's color and a light tint of it,
 *  the stamps until the reward and the picture on them, and kind and reward in both languages.
 *  The pictures are in public/home. */
export const SHOPS = [
  {
    model: 'cup', picture: '/home/cup.webp', color: '#0f766e', tint: '#dcf3ee', name: 'Café Sonne', need: 9, stamp: '/home/stamps/coffee.webp',
    de: { kind: 'Café', reward: 'Jeder 10. Kaffee gratis' },
    en: { kind: 'Café', reward: 'Every 10th coffee free' },
  },
  {
    model: 'croissant', picture: '/home/croissant.webp', color: '#c2691c', tint: '#ffeed6', name: 'Backstube Emma', need: 8, stamp: '/home/stamps/croissant.webp',
    de: { kind: 'Bäckerei', reward: 'Nach 8 Besuchen ein Stück Kuchen' },
    en: { kind: 'Bakery', reward: 'A slice of cake after 8 visits' },
  },
  {
    model: 'scissors', picture: '/home/scissors.webp', color: '#2563eb', tint: '#e1ebff', name: 'Salon Schnitt', need: 5, stamp: '/home/stamps/barber.webp',
    de: { kind: 'Friseur', reward: 'Jeder 6. Haarschnitt zum halben Preis' },
    en: { kind: 'Hair salon', reward: 'Every 6th haircut half price' },
  },
  {
    model: 'flowers', picture: '/home/flowers.webp', color: '#cf3f77', tint: '#ffe5ee', name: 'Blumen Rosa', need: 7, stamp: '/home/stamps/bouquet.webp',
    de: { kind: 'Blumenladen', reward: 'Jeder 8. Strauß gratis' },
    en: { kind: 'Flower shop', reward: 'Every 8th bouquet free' },
  },
  {
    model: 'icecream', picture: '/home/icecream.webp', color: '#0e8fa8', tint: '#dff5fa', name: 'Eis Milano', need: 10, stamp: '/home/stamps/ice.webp',
    de: { kind: 'Eisdiele', reward: '10 Kugeln, dann 2 gratis' },
    en: { kind: 'Ice cream shop', reward: '10 scoops, then 2 free' },
  },
  {
    model: 'pizza', picture: '/home/pizza.webp', color: '#d3402c', tint: '#ffe7df', name: 'Pizzeria Roma', need: 9, stamp: '/home/stamps/pizza.webp',
    de: { kind: 'Pizzeria', reward: 'Jede 10. Pizza gratis' },
    en: { kind: 'Pizzeria', reward: 'Every 10th pizza free' },
  },
  {
    model: 'polish', picture: '/home/polish.webp', color: '#a8307e', tint: '#f9e4f4', name: 'Studio Lola', need: 6, stamp: '/home/stamps/nails.webp',
    de: { kind: 'Nagelstudio', reward: 'Nach 6 Terminen eine Maniküre gratis' },
    en: { kind: 'Nail studio', reward: 'A free manicure after 6 visits' },
  },
  {
    model: 'bone', picture: '/home/bone.webp', color: '#7a5af0', tint: '#ece7ff', name: 'Pfotenglück', need: 5, stamp: '/home/stamps/paw.webp',
    de: { kind: 'Hundesalon', reward: 'Nach 5 Terminen ein Bad gratis' },
    en: { kind: 'Dog salon', reward: 'A free bath after 5 visits' },
  },
] as const;

export type Shop = (typeof SHOPS)[number];
