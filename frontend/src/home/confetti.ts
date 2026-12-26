import { calm } from './motion';

const COLORS = ['#ff5a4d', '#ffd21f', '#0f766e', '#3aa0ff'];
const PIECES = 90;
/** How many steps the pieces fly, with 60 steps a second. */
const STEPS = 130;

/** Throws paper confetti over the page, from the middle of an element. */
export function confetti(from: Element) {
  if (calm()) return;
  const box = from.getBoundingClientRect();
  const sharp = Math.min(2, devicePixelRatio);
  const canvas = document.createElement('canvas');
  canvas.width = innerWidth * sharp;
  canvas.height = innerHeight * sharp;
  canvas.style.cssText =
    'position:fixed;inset:0;width:100%;height:100%;z-index:150;pointer-events:none';
  document.body.append(canvas);

  const pen = canvas.getContext('2d')!;
  const pieces = Array.from({ length: PIECES }, (_, i) => {
    const angle = Math.random() * Math.PI * 2;
    const speed = 5 + Math.random() * 11;
    return {
      x: box.left + box.width / 2,
      y: box.top + box.height / 2,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 7,
      size: 6 + Math.random() * 7,
      turn: Math.random() * 6,
      spin: 0.1 + Math.random() * 0.2,
      color: COLORS[i % COLORS.length],
    };
  });

  const fly = () => {
    for (const piece of pieces) {
      piece.vx *= 0.985;
      piece.vy = piece.vy * 0.985 + 0.36;
      piece.x += piece.vx;
      piece.y += piece.vy;
      piece.turn += piece.spin;
    }
  };

  let start = 0;
  let step = 0;
  const draw = (now: number) => {
    start ||= now;
    // By the clock, because some screens show 120 pictures a second.
    for (const due = Math.min(STEPS, ((now - start) / 1000) * 60); step < due; step++) fly();
    pen.setTransform(sharp, 0, 0, sharp, 0, 0);
    pen.clearRect(0, 0, innerWidth, innerHeight);
    pen.globalAlpha = 1 - step / STEPS;
    for (const piece of pieces) {
      pen.save();
      pen.translate(piece.x, piece.y);
      pen.rotate(piece.turn);
      pen.scale(1, Math.cos(piece.turn * 2));
      pen.fillStyle = piece.color;
      pen.fillRect(-piece.size / 2, -piece.size / 3, piece.size, piece.size * 0.66);
      pen.restore();
    }
    if (step < STEPS) requestAnimationFrame(draw);
    else canvas.remove();
  };
  requestAnimationFrame(draw);
}
