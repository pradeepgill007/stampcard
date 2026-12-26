// Small drawings for canvases: on the screens of the phones, on the cards and in the 3D scenes.

type Pen = CanvasRenderingContext2D;

/** The two colors of the logo. */
export const GREEN = '#0f766e';
export const YELLOW = '#fde047';

/** The gift of the logo, in a box of 32 x 32. */
export const GIFT =
  'M6 10L6.54 10Q5.63 8.28 6.09 6.68Q6.75 4.4 9.32 4.04Q13.46 3.46 16 7.54Q18.54 3.46 22.68 4.04Q25.25 4.4 25.91 6.68Q26.37 8.28 25.46 10L26 10C27.1 10 28 10.9 28 12L28 14C28 15.1 27.1 16 26 16L18 16L18 9.8L14 9.8L14 16L6 16C4.9 16 4 15.1 4 14L4 12C4 10.9 4.9 10 6 10Z' +
  'M18 28L18 18L26 18L26 25.6C26 26.93 24.93 28 23.6 28L18 28Z' +
  'M6 18L14 18L14 28L8.4 28C7.07 28 6 26.93 6 25.6Z' +
  'M10.05 10L13.94 10Q12.24 6.66 9.73 7.01Q9.09 7.1 8.98 7.5Q8.77 8.22 9.77 9.46Q9.95 9.69 10.04 9.98Q10.04 9.99 10.05 10Z' +
  'M18.06 10L21.95 10Q21.96 9.99 21.96 9.98Q22.05 9.69 22.23 9.46Q23.23 8.22 23.02 7.5Q22.91 7.1 22.27 7.01Q19.76 6.66 18.06 10Z';

/** An example QR code that says "Stammstempel": 25 rows of 25 bits. */
const QR = [
  0x1fd337f, 0x1059d41, 0x174fa5d, 0x174c15d, 0x174635d, 0x1041241, 0x1fd557f, 0x0001700, 0x087d183,
  0x1a069b4, 0x1b71f63, 0x0b9e879, 0x0bf4b69, 0x11b792e, 0x16614e3, 0x16aeafe, 0x17d35fd, 0x001bd1f,
  0x1fdbf55, 0x1045919, 0x174fbf6, 0x17495c5, 0x1741225, 0x105e889, 0x1fc7bd1,
];

let giftPath: Path2D | undefined;
/** The gift with its middle at (x, y), in a box `size` wide. */
export function drawGift(pen: Pen, x: number, y: number, size: number, color: string) {
  giftPath ??= new Path2D(GIFT);
  pen.save();
  pen.translate(x - size / 2, y - size / 2);
  pen.scale(size / 32, size / 32);
  pen.fillStyle = color;
  pen.fill(giftPath);
  pen.restore();
}

export function drawQr(pen: Pen, x: number, y: number, size: number, color: string) {
  const squares = new Path2D();
  QR.forEach((row, line) => {
    for (let i = 0; i < 25; i++) if ((row >> (24 - i)) & 1) squares.rect(i, line, 1, 1);
  });
  pen.save();
  pen.translate(x, y);
  pen.scale(size / 25, size / 25);
  pen.fillStyle = color;
  pen.fill(squares);
  pen.restore();
}

/** A filled box with round corners. */
export function drawBox(
  pen: Pen,
  [x, y, width, height]: [number, number, number, number],
  radius: number,
  color: string,
) {
  pen.beginPath();
  pen.roundRect(x, y, width, height, radius);
  pen.fillStyle = color;
  pen.fill();
}

export function drawDot(pen: Pen, x: number, y: number, radius: number, color: string) {
  pen.beginPath();
  pen.arc(x, y, radius, 0, Math.PI * 2);
  pen.fillStyle = color;
  pen.fill();
}

/** The tick in a stamp that is `size` wide, with the middle of the stamp at (x, y). */
export function drawTick(pen: Pen, x: number, y: number, size: number, color: string) {
  pen.strokeStyle = color;
  pen.lineWidth = size * 0.115;
  pen.lineCap = pen.lineJoin = 'round';
  pen.beginPath();
  pen.moveTo(x - size * 0.18, y + size * 0.01);
  pen.lineTo(x - size * 0.04, y + size * 0.15);
  pen.lineTo(x + size * 0.2, y - size * 0.14);
  pen.stroke();
}

/** The card symbol of the logo: five stamps and the gift. */
export function drawSymbol(pen: Pen, x: number, y: number, width: number, gift: string) {
  pen.save();
  pen.translate(x, y);
  pen.scale(width / 94, width / 94);
  drawBox(pen, [0, 0, 94, 66], 14, GREEN);
  for (const [a, b] of [[21, 20], [47, 20], [73, 20], [21, 46], [47, 46]]) drawDot(pen, a, b, 8.8, '#fff');
  drawGift(pen, 73.2, 46.2, 30.4, gift);
  pen.restore();
}
