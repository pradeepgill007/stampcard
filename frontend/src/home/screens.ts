import { drawBox, drawDot, drawGift, drawQr, drawSymbol, drawTick, GREEN } from './draw';
import { fontsReady, round } from './fonts';
import type { Texts } from './texts';

type Pen = CanvasRenderingContext2D;
export type ScreenKind = 'chat' | 'join' | 'scan' | 'card' | 'full';

/** Size of the canvas for a phone's screen. */
export const WIDTH = 500;
export const HEIGHT = 1086;

const MIDDLE = WIDTH / 2;
const INK = '#14302c';
const SOFT = '#5b736e';
const SHOP = 'Café Sonne';
const NEED = 9;
const FONT = round.style.fontFamily;

export const screenFontsReady = () => fontsReady(`600 20px ${FONT}`, `500 20px ${FONT}`);

function write(
  pen: Pen,
  text: string,
  x: number,
  y: number,
  size: number,
  { color = INK, align = 'left', weight = 600 }: { color?: string; align?: CanvasTextAlign; weight?: number } = {},
) {
  pen.font = `${weight} ${size}px ${FONT}`;
  pen.fillStyle = color;
  pen.textAlign = align;
  pen.textBaseline = 'alphabetic';
  pen.fillText(text, x, y);
}

/** A stamp card, 444 x 300, with nine stamps and the gift. */
function drawCard(pen: Pen, x: number, y: number, count: number, gift: string) {
  drawBox(pen, [x, y, 444, 300], 34, '#fff');
  write(pen, `${count}/${NEED}`, x + 31, y + 60, 38);
  for (let i = 0; i <= NEED; i++) {
    const a = x + 64.3 + (i % 5) * 78.9;
    const b = y + 143.6 + Math.floor(i / 5) * 78.9;
    const isGift = i === NEED;
    const isOn = isGift ? count >= NEED : i < count;
    drawDot(pen, a, b, 33.2, !isOn ? '#dbe8e4' : isGift ? gift : GREEN);
    if (isGift) drawGift(pen, a, b - 1.3, 47.8, isOn ? GREEN : '#9db3ad');
    else if (isOn) drawTick(pen, a, b, 66.4, '#fff');
  }
}

function drawChat(pen: Pen, words: Texts['screen'], gift: string) {
  pen.fillStyle = '#efe8dd';
  pen.fillRect(0, 0, WIDTH, HEIGHT);
  pen.fillStyle = '#fff';
  pen.fillRect(0, 0, WIDTH, 178);
  drawDot(pen, 68, 122, 34, GREEN);
  drawGift(pen, 68, 121, 44, gift);
  write(pen, 'Stammstempel', 120, 134, 33);

  let y = 236;
  const bubble = (lines: string[], mine: boolean) => {
    pen.font = `500 27px ${FONT}`;
    const width = Math.max(...lines.map((line) => pen.measureText(line).width)) + 48;
    const height = lines.length * 36 + 34;
    const x = mine ? WIDTH - 28 - width : 28;
    drawBox(pen, [x, y, width, height], 26, mine ? '#d6f5c8' : '#fff');
    lines.forEach((line, i) => write(pen, line, x + 24, y + 44 + i * 36, 27, { weight: 500 }));
    y += height + 22;
  };
  bubble(words.ask, true);
  bubble(words.reply, false);
  bubble([SHOP], true);

  drawBox(pen, [26, HEIGHT - 122, WIDTH - 128, 74], 37, '#fff');
  drawDot(pen, WIDTH - 55, HEIGHT - 85, 37, '#25a566');
  pen.fillStyle = '#fff';
  pen.beginPath();
  pen.moveTo(WIDTH - 70, HEIGHT - 104);
  pen.lineTo(WIDTH - 34, HEIGHT - 85);
  pen.lineTo(WIDTH - 70, HEIGHT - 66);
  pen.lineTo(WIDTH - 63, HEIGHT - 85);
  pen.fill();
}

function drawJoin(pen: Pen, words: Texts['screen'], gift: string) {
  drawSymbol(pen, MIDDLE - 88, 180, 176, gift);
  write(pen, words.welcome, MIDDLE, 400, 42, { align: 'center' });
  write(pen, SHOP, MIDDLE, 450, 32, { color: SOFT, align: 'center', weight: 500 });
  drawCard(pen, 28, 506, 0, gift);
  drawBox(pen, [40, 860, WIDTH - 80, 112], 56, GREEN);
  write(pen, words.getCard, MIDDLE, 931, 40, { color: '#fff', align: 'center' });
}

function drawScan(pen: Pen, words: Texts['screen'], count: number) {
  write(pen, words.scan, MIDDLE, 150, 38, { align: 'center' });
  drawBox(pen, [40, 200, WIDTH - 80, 520], 40, '#fff');
  drawQr(pen, MIDDLE - 130, 330, 260, INK);
  pen.strokeStyle = GREEN;
  pen.lineWidth = 12;
  pen.lineCap = 'round';
  for (const [x, y, right, down] of [
    [86, 266, 70, 70],
    [WIDTH - 86, 266, -70, 70],
    [86, 654, 70, -70],
    [WIDTH - 86, 654, -70, -70],
  ]) {
    pen.beginPath();
    pen.moveTo(x + right, y);
    pen.lineTo(x, y);
    pen.lineTo(x, y + down);
    pen.stroke();
  }
  drawBox(pen, [40, 770, WIDTH - 80, 116], 58, GREEN);
  write(pen, words.giveStamp, MIDDLE, 843, 42, { color: '#fff', align: 'center' });
  write(pen, `${SHOP} · ${count}/${NEED}`, MIDDLE, 950, 30, { color: SOFT, align: 'center', weight: 500 });
}

function drawOwnCard(pen: Pen, words: Texts['screen'], count: number, gift: string, full: boolean) {
  drawDot(pen, 71, 133, 37, GREEN);
  write(pen, SHOP[0], 71, 147, 42, { color: '#fff', align: 'center' });
  write(pen, SHOP, 126, 145, 38);
  pen.save();
  pen.shadowColor = 'rgba(15, 60, 55, 0.18)';
  pen.shadowBlur = 26;
  pen.shadowOffsetY = 10;
  drawBox(pen, [28, 204, 444, 300], 34, '#fff');
  pen.restore();
  drawCard(pen, 28, 204, count, gift);

  drawBox(pen, [28, 536, 444, 460], 34, full ? gift : '#fff');
  if (full) {
    drawGift(pen, MIDDLE, 690, 220, GREEN);
    write(pen, words.full, MIDDLE, 876, 50, { align: 'center' });
    write(pen, words.won, MIDDLE, 926, 27, { align: 'center', weight: 500 });
  } else {
    drawQr(pen, MIDDLE - 135, 578, 270, INK);
    write(pen, words.cardNumber, MIDDLE, 906, 32, { align: 'center' });
    write(pen, words.showCode, MIDDLE, 950, 24, { color: SOFT, align: 'center', weight: 500 });
  }
}

/** Paints what a phone shows: the chat, the sign-up, the owner's scanner, or a customer's card. */
export function paintScreen(
  pen: Pen,
  kind: ScreenKind,
  words: Texts['screen'],
  { count = 5, tint = '#e6f7cd', gift = '#ffd21f' } = {},
) {
  pen.fillStyle = tint;
  pen.fillRect(0, 0, WIDTH, HEIGHT);
  if (kind === 'chat') drawChat(pen, words, gift);
  else if (kind === 'join') drawJoin(pen, words, gift);
  else if (kind === 'scan') drawScan(pen, words, count);
  else drawOwnCard(pen, words, count, gift, kind === 'full');
}
