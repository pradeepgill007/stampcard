import * as THREE from 'three';
import { drawBox, drawDot, drawGift, drawTick } from '../draw';
import { fontsReady, headline, round } from '../fonts';
import { buzz, calm, once } from '../motion';
import type { SceneHandle } from '../Scene';
import { type Shop, SHOPS } from '../shops';
import { TEXTS } from '../texts';
import { phone as phoneModel, plasticCard } from '../three/models';
import { capsule, drawing, extrude, giftShape, group, mat, mesh, roundRect } from '../three/shapes';
import { ease, lerp, type Point, Stage } from '../three/stage';

type Pen = CanvasRenderingContext2D;
const DISPLAY = headline.style.fontFamily;
const ROUND = round.style.fontFamily;
const COUNT = SHOPS.length;

const load = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });

/** The front of a shop's card, 640 x 400: its name, its picture and the stamps so far. */
function drawCard(pen: Pen, shop: Shop, picture: HTMLImageElement) {
  pen.fillStyle = shop.color;
  pen.fillRect(0, 0, 640, 400);
  const shine = pen.createLinearGradient(0, 0, 384, 400);
  shine.addColorStop(0, 'rgba(255, 255, 255, 0.26)');
  shine.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
  pen.fillStyle = shine;
  pen.fillRect(0, 0, 640, 400);
  pen.fillStyle = '#fff';
  pen.font = `600 50px ${ROUND}`;
  pen.textBaseline = 'alphabetic';
  pen.fillText(shop.name, 38, 84);
  pen.drawImage(picture, 510, 24, 96, 96);

  const count = Math.ceil(shop.need * 0.6);
  const inRow = Math.min(5, Math.ceil((shop.need + 1) / 2));
  for (let i = 0; i <= shop.need; i++) {
    const x = 79 + (i % inRow) * 96;
    const y = 206 + Math.floor(i / inRow) * 96;
    drawDot(pen, x, y, 39, i < count ? '#fff' : 'rgba(255, 255, 255, 0.3)');
    if (i === shop.need) drawGift(pen, x, y, 51.5, 'rgba(255, 255, 255, 0.95)');
    else if (i < count) drawTick(pen, x, y, 78, shop.color);
  }
}

/** Where a card goes on its way from the wallet (0) to the phone (1): only up until it is out, and then forward too. */
const forward = (way: number) => Math.max(0, (way - 0.4) / 0.6);

/** Two pieces of leather with seams. The cards stand in between. */
function makeWallet() {
  const [side, top] = [2, 1.12];
  const front = new THREE.Shape();
  front.moveTo(-side + 0.3, -top);
  front.lineTo(side - 0.3, -top);
  front.quadraticCurveTo(side, -top, side, -top + 0.3);
  front.lineTo(side, top - 0.12);
  front.quadraticCurveTo(side, top, side - 0.12, top);
  // the notch for the thumb
  front.lineTo(0.62, top);
  front.quadraticCurveTo(0.5, top, 0.46, top - 0.12);
  front.absarc(0, top - 0.1, 0.44, 0, -Math.PI, true);
  front.quadraticCurveTo(-0.5, top, -0.62, top);
  front.lineTo(-side + 0.12, top);
  front.quadraticCurveTo(-side, top, -side, top - 0.12);
  front.lineTo(-side, -top + 0.3);
  front.quadraticCurveTo(-side, -top, -side + 0.3, -top);

  const outer = group(
    mesh(extrude(front, 0.16, 0.05, 5), mat('#ff5a4d', 0.45)),
    mesh(giftShape(0.56, 0.05), mat('#ffd21f', 0.4), { at: [0, -0.3, 0.12] }),
  );
  const thread = mat('#ffe3df', 0.6);
  const stitch = (x: number, y: number, turn: number) =>
    outer.add(mesh(capsule(0.022, 0.13), thread, { at: [x, y, 0.115], turn: [0, 0, turn], shadow: false }));
  for (let i = 0; i < 17; i++) stitch(-1.68 + i * 0.21, -top + 0.17, Math.PI / 2);
  for (let i = 0; i < 8; i++) {
    stitch(side - 0.17, -0.78 + i * 0.215, 0);
    stitch(-side + 0.17, -0.78 + i * 0.215, 0);
  }
  const inner = group(mesh(extrude(roundRect(4, 2.7, 0.3), 0.16, 0.05, 5, 6), mat('#d13f33', 0.75)));
  inner.position.y = 0.24;
  /** The emptier, the flatter: the front follows the cards that leave, and the back waits for the last one. */
  const flatten = (ways: number[]) => {
    const gone = ways.reduce((sum, way) => sum + way, 0) / COUNT;
    outer.position.z = lerp(0.42, 0.12, gone);
    inner.position.z = lerp(-0.42, -0.12, forward(ways[0]));
  };
  return { wallet: group(inner, outer), flatten };
}

/** A full wallet empties itself into the phone. A tap sends the cards back and forth. */
export async function wallet(host: HTMLElement): Promise<SceneHandle> {
  const titleFont = `400 46px ${DISPLAY}`;
  const [pictures] = await Promise.all([
    Promise.all(SHOPS.map((shop) => load(shop.picture))),
    fontsReady(`600 60px ${ROUND}`, titleFont),
  ]);
  const stage = new Stage(host, {
    fov: 24,
    sunAt: [-4, 7, 9],
    sun: 2,
    sky: 1.4,
    room: 0.5,
    ground: '#cfe8b4',
    shadows: 5.5,
    turn: { home: [0.12, 0.03], side: 0.4, up: 0.14, sway: 0.05 },
    onTap: () => void send(),
  });
  const headlineBox = host.parentElement!.querySelector('h2')!;

  let words = TEXTS.de;
  /** How many cards have arrived in the phone. The last shop's card comes in first and lies on top. */
  let arrived = 0;
  const screen = drawing(500, 1086, (pen, width, height) => {
    pen.fillStyle = '#e6f7cd';
    pen.fillRect(0, 0, width, height);
    pen.fillStyle = '#1f3b2a';
    pen.textBaseline = 'alphabetic';
    pen.font = titleFont;
    pen.fillText(words.wallet.yourCards, 32, 138);
    if (!arrived) {
      pen.strokeStyle = '#a5cf78';
      pen.lineWidth = 5;
      pen.setLineDash([16, 14]);
      pen.beginPath();
      pen.roundRect(30, 186, 440, 275, 34);
      pen.stroke();
      pen.setLineDash([]);
    }
    for (let i = 0; i < arrived; i++) {
      const y = 178 + i * 82;
      const shop = COUNT - 1 - i;
      pen.save();
      pen.shadowColor = 'rgba(25, 26, 34, 0.28)';
      pen.shadowBlur = 22;
      pen.shadowOffsetY = -3;
      drawBox(pen, [26, y, 448, 280], 34, '#fff');
      pen.shadowColor = 'transparent';
      pen.clip();
      pen.translate(26, y);
      pen.scale(0.7, 0.7);
      drawCard(pen, SHOPS[shop], pictures[shop]);
      pen.restore();
    }
  });
  const showArrived = (count: number) => {
    arrived = count;
    screen.draw();
  };
  const phoneBody = phoneModel(screen.texture);
  phoneBody.scale.setScalar(1.12);
  const phone = group(phoneBody);
  const { wallet: purse, flatten } = makeWallet();
  const cards = SHOPS.map((shop, i) => {
    const front = drawing(640, 400, (pen) => drawCard(pen, shop, pictures[i]));
    front.draw();
    return plasticCard(front.texture);
  });
  stage.root.add(phone, purse, ...cards);

  const purseY = -2.4;
  /** Place and lean of a card in the wallet. */
  const seat = (i: number) => ({
    at: [Math.sin(i * 2.4) * 0.2, purseY + 1.62 - (i / 7) * 1.15, -0.32 + (i / 7) * 0.62] as Point,
    lean: Math.sin(i * 1.9 + 0.6) * 0.13,
  });
  /** Place of a card in the phone, where `screen` draws it. */
  const place = (slot: number): Point => [0, phone.position.y + 0.73 - slot * 0.266, -0.95];
  /** How far each card is on its way from the wallet (0) to the phone (1). */
  const ways = SHOPS.map(() => 0);
  flatten(ways);
  let inPhone = false;
  let busy = false;
  let phoneY = 0.5;
  stage.onResize = () => {
    if (stage.wide) stage.fit(12.4, 7.4, [0, 0.05, 1], [-3.05, -0.4, 0]);
    else stage.fitBelow(headlineBox, { height: 780, top: 180, bottom: 80 }, 4.9, 9.1, [0, 0.05, 1], [0, 0.02, 0]);
    phoneY = stage.wide ? 0.62 : 0.5;
    phone.position.set(0, phoneY, -1.15);
    purse.position.y = purseY;
    if (busy || inPhone) return;
    cards.forEach((card, i) => {
      const { at, lean } = seat(i);
      card.position.set(...at);
      card.rotation.set(0, 0, lean);
    });
  };

  async function send() {
    if (busy) return;
    busy = true;
    const goesIn = !inPhone;
    // The card in front leaves the wallet first and comes back last.
    const order = [...cards.keys()];
    if (goesIn) order.reverse();
    await Promise.all(
      order.map((i, turn) => {
        const card = cards[i];
        const slot = COUNT - 1 - i;
        const { at: from, lean } = seat(i);
        const side = i % 2 ? 1 : -1;
        return stage.move(
          760,
          (k) => {
            const way = goesIn ? k : 1 - k;
            const to = place(slot);
            // an arc to the front and to the side
            const arc = Math.sin(forward(way) * Math.PI);
            card.position.set(
              lerp(from[0], to[0], way) + side * arc * 0.8,
              lerp(from[1], to[1], way) + Math.sin(way * Math.PI),
              lerp(from[2], to[2], forward(way)) + arc * 1.9,
            );
            card.rotation.set(arc * -0.5, side * arc * 0.9, lean * (1 - way) + side * arc * 0.35);
            card.scale.setScalar(lerp(1, 0.425, way));
            ways[i] = way;
            flatten(ways);
            // In the phone, the card is a part of the picture on the screen.
            card.visible = !goesIn || k < 1;
            if (goesIn && k === 1) {
              showArrived(slot + 1);
              buzz(4);
            }
            if (!goesIn && k > 0.02 && arrived > slot) showArrived(slot);
          },
          ease.inOut,
          turn * 165,
        );
      }),
    );
    inPhone = goesIn;
    busy = false;
    void stage.move(420, (k) => phone.scale.setScalar(1 + Math.sin(k * Math.PI) * 0.05), ease.linear);
  }

  stage.onFrame((time) => {
    phone.rotation.y = Math.sin(time * 0.8) * 0.1;
    phone.position.y = phoneY + Math.sin(time * 1.3) * 0.05;
  });
  stage.start();
  const callOff = once(host, 1300, () => {
    if (!inPhone && !calm()) void send();
  });

  return {
    speak(lang) {
      words = TEXTS[lang];
      screen.draw();
      stage.resize();
    },
    dispose() {
      callOff();
      stage.dispose();
    },
  };
}
