import * as THREE from 'three';
import { GREEN, YELLOW } from '../draw';
import { fontsReady, headline, reading } from '../fonts';
import { buzz, calm } from '../motion';
import type { SceneHandle } from '../Scene';
import { HEIGHT, paintScreen, type ScreenKind, screenFontsReady, WIDTH } from '../screens';
import { TEXTS } from '../texts';
import { paperCup, phone as phoneModel } from '../three/models';
import { cylinder, dice, drawing, group, mat, mesh } from '../three/shapes';
import { ease, lerp, type Point, Stage } from '../three/stage';

const DISPLAY = headline.style.fontFamily;
const TEXT = reading.style.fontFamily;
const RED = 'rgba(226, 55, 75, 0.85)';
/** Height of the ground. */
const GROUND = -2.75;

/** The old paper card. */
function drawPaper(pen: CanvasRenderingContext2D, width: number, height: number, title: string) {
  pen.fillStyle = '#fffbea';
  pen.fillRect(0, 0, width, height);
  pen.fillStyle = pen.strokeStyle = GREEN;
  pen.font = `400 78px ${DISPLAY}`;
  pen.fillText(title, 58, 128);
  for (let i = 0; i < 10; i++) {
    const x = 60 + (i % 5) * 193;
    const y = 200 + Math.floor(i / 5) * 210;
    pen.strokeStyle = GREEN;
    pen.lineWidth = 8;
    pen.strokeRect(x, y, 172, 180);
    if (i > 3) continue;
    pen.save();
    pen.translate(x + 86, y + 92);
    pen.rotate([0.3, -0.4, 0.1, -0.2][i]);
    pen.strokeStyle = pen.fillStyle = RED;
    pen.lineWidth = 13;
    pen.beginPath();
    pen.arc(0, 0, 56, 0, Math.PI * 2);
    pen.stroke();
    pen.font = `700 62px ${TEXT}`;
    pen.textAlign = 'center';
    pen.fillText('OK', 0, 22);
    pen.restore();
  }
  // the ring that a coffee cup left
  pen.strokeStyle = 'rgba(140, 86, 40, 0.32)';
  pen.lineWidth = 17;
  pen.beginPath();
  pen.arc(880, 128, 100, 0.2, 6);
  pen.stroke();
}

/** A sheet that can be crumpled, from 0 (flat) to 1 (a ball). */
function makeSheet(map: THREE.Texture) {
  const geometry = new THREE.PlaneGeometry(3.55, 2.3, 26, 17);
  const { position, uv } = geometry.attributes;
  const flat = Float32Array.from(position.array);
  const random = dice(7);
  const crumpled = Float32Array.from({ length: flat.length });
  for (let i = 0; i < position.count; i++) {
    const around = uv.getX(i) * 7.4;
    const down = 0.25 + uv.getY(i) * 2.65;
    const radius = 0.7 * (0.72 + random() * 0.42);
    crumpled[i * 3] = Math.cos(around) * Math.sin(down) * radius;
    crumpled[i * 3 + 1] = Math.cos(down) * radius;
    crumpled[i * 3 + 2] = Math.sin(around) * Math.sin(down) * radius;
  }
  const creases = Float32Array.from(flat, () => random() - 0.5);

  const material = new THREE.MeshStandardMaterial({
    map,
    side: THREE.DoubleSide,
    roughness: 0.92,
    flatShading: true,
  });
  const sheet = mesh(geometry, material);
  sheet.frustumCulled = false;
  const crumple = (k: number) => {
    const wild = Math.sin(k * Math.PI) * 0.42;
    for (let i = 0; i < flat.length; i++) {
      position.array[i] = lerp(flat[i], crumpled[i], k) + creases[i] * wild;
    }
    position.needsUpdate = true;
  };
  return { sheet, crumple };
}

function makeBin() {
  const white = mat('#ffffff');
  const flat: Point = [Math.PI / 2, 0, 0];
  const bin = group(
    mesh(cylinder(0.78, 0.62, 1.45, 28), mat('#ff5a4d', 0.35), { at: [0, 0.72, 0] }),
    mesh(cylinder(0.7, 0.7, 0.02, 28), new THREE.MeshBasicMaterial({ color: '#8f2a22' }), {
      at: [0, 1.44, 0],
      shadow: false,
    }),
    mesh(new THREE.TorusGeometry(0.8, 0.075, 10, 36), white, { at: [0, 1.44, 0], turn: flat }),
  );
  for (const y of [0.45, 0.95]) {
    bin.add(mesh(new THREE.TorusGeometry(0.66 + y * 0.11, 0.035, 8, 36), white, { at: [0, y, 0], turn: flat }));
  }
  return bin;
}

/** Keeps a thing in front of everything else, whatever stands closer: it is drawn last, on a wiped depth. */
function bringToFront(thing: THREE.Group) {
  thing.traverse((part) => {
    if (!(part instanceof THREE.Mesh)) return;
    part.material = (part.material as THREE.Material).clone();
    part.material.transparent = true;
    part.renderOrder = 10;
  });
  const wipe = new THREE.Mesh(
    new THREE.PlaneGeometry(0.01, 0.01),
    new THREE.MeshBasicMaterial({ transparent: true, colorWrite: false, depthWrite: false, depthTest: false }),
  );
  wipe.frustumCulled = false;
  wipe.renderOrder = 9;
  wipe.onBeforeRender = (renderer) => renderer.clearDepth();
  thing.add(wipe);
}

/** A paper card gets crumpled and thrown away, and the phone takes over. Then the phone flies on and the next paper
 *  card comes in, so everything only ever runs forward. `onStar` tells when the star bursts out and goes. */
export async function paper(
  host: HTMLElement,
  onStar: (star: 'waiting' | 'on' | 'off') => void,
): Promise<SceneHandle> {
  await Promise.all([screenFontsReady(), fontsReady(`700 60px ${TEXT}`, `400 60px ${DISPLAY}`)]);
  const stage = new Stage(host, {
    fov: 24,
    sunAt: [-4, 9, 7],
    sun: 1.9,
    sky: 1.5,
    ground: '#cfe8b4',
    shadows: 5,
    turn: { home: [0, 0], side: 0.3, up: 0.1, sway: 0.03 },
    onTap: () => {
      buzz();
      void play();
    },
  });
  const headlineBox = host.parentElement!.querySelector('h1')!;

  let words = TEXTS.de;
  const print = drawing(1065, 690, (pen, width, height) => drawPaper(pen, width, height, words.hero.paperCard));
  const { sheet, crumple } = makeSheet(print.texture);
  const card = group(sheet);
  const bin = makeBin();
  const cup = paperCup('#ffd21f');
  cup.scale.setScalar(0.9);

  let shown: { kind: ScreenKind; count: number } = { kind: 'card', count: 4 };
  const screen = drawing(WIDTH, HEIGHT, (pen) =>
    paintScreen(pen, shown.kind, words.screen, { count: shown.count, tint: '#d5f0b0', gift: YELLOW }),
  );
  const show = (kind: ScreenKind, count: number) => {
    shown = { kind, count };
    screen.draw();
  };
  const phone = phoneModel(screen.texture);
  phone.scale.setScalar(1.24);
  phone.visible = false;
  bringToFront(phone);
  // Frame, screen and camera lie very close together.
  phone.children.slice(1, 4).forEach((part, i) => {
    const { material } = part as THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
    Object.assign(material, {
      polygonOffset: true,
      polygonOffsetFactor: -1 - i,
      polygonOffsetUnits: -8 * (i + 1),
    });
  });
  stage.root.add(card, bin, cup, phone);
  stage.floor(GROUND, '#3b5a20', 0.2);

  /** Whether the paper lies in the bin and the phone is there. */
  let thrown = false;
  let busy = false;
  let waited = 0;
  /** Where the paper card hangs, where it falls in, and where the phone stands. */
  let home: Point = [0, 0, 0];
  let mouth: Point = [0, 0, 0];
  let phoneX = 0;

  stage.onResize = () => {
    const { wide } = stage;
    if (wide) stage.fit(13.5, 7, [0, 0.12, 1], [-3.1, -0.25, 0]);
    else stage.fitBelow(headlineBox, { height: 776, top: 204, bottom: 180 }, 4.75, 8.9, [0, 0.12, 1], [0, -0.42, 0]);
    bin.position.set(wide ? 1.9 : 1.28, GROUND, -0.1);
    cup.position.set(wide ? -1.7 : -1.45, GROUND, 0.1);
    home = wide ? [0.1, 0.7, 0] : [0, 0.42, 0];
    mouth = [bin.position.x, GROUND + 1.2, -0.1];
    phoneX = wide ? 0 : -0.3;
    if (busy) return;
    card.position.set(...(thrown ? mouth : home));
    phone.position.x = phoneX;
  };

  async function throwAway() {
    const { x, y, z } = card.rotation;
    await stage.move(
      620,
      (k) => {
        crumple(k);
        card.rotation.set(lerp(x, 1.2, k), lerp(y, 1.6, k), lerp(z, 0.63, k));
        card.position.set(home[0], home[1] + Math.sin(k * Math.PI) * 0.25, 0.4 * k);
      },
      ease.inOut,
    );
    await stage.move(
      560,
      (k) => {
        const hop = Math.sin(k * Math.PI) * 1.5;
        card.position.set(
          lerp(home[0], mouth[0], k),
          lerp(home[1], mouth[1] - 0.45, k) + hop,
          lerp(0.4, mouth[2], k),
        );
        card.rotation.set(1.2 + k * 5, 1.6 + k * 4, 0.63 + k * 3);
        card.scale.setScalar(1 - k * 0.32);
      },
      ease.linear,
    );
    card.visible = false;
    onStar('waiting');
    void stage.move(
      520,
      (k) => {
        const squeeze = Math.sin(k * Math.PI * 2);
        bin.rotation.z = Math.sin(k * 15) * 0.1 * (1 - k);
        bin.scale.set(1 + squeeze * 0.06, 1 - squeeze * 0.08, 1);
      },
      ease.linear,
    );

    show('card', 4);
    phone.visible = true;
    await stage.move(
      680,
      (k) => {
        phone.position.set(phoneX, lerp(-6.6, -0.32, k), 0.55);
        phone.rotation.set(0, (1 - k) * 5 - 0.22, 0.05 * k);
      },
      ease.back,
    );
    for (const count of [6, 8, 9]) {
      show('card', count);
      await stage.move(230, (k) => {
        phone.position.z = 0.55 - Math.sin(k * Math.PI) * 0.3;
      }, ease.linear);
    }
    show('full', 9);
    onStar('on');
  }

  async function nextCard() {
    onStar('off');
    const { y } = phone.rotation;
    const away = stage.move(
      620,
      (k) => {
        phone.position.y = lerp(-0.32, 9, k);
        phone.rotation.y = y - k * 1.6;
      },
      (t) => t * t,
    );
    await stage.move(260, () => {});
    // It comes up in front of cup and bin, and only then moves back above them.
    const rise = (k: number) => {
      card.position.set(home[0], lerp(-7.5, home[1], k), 2.2 * (1 - k ** 8));
      card.rotation.set(-0.5 * (1 - k), 0.5 * (1 - k), -0.07 + 0.3 * (1 - k));
    };
    crumple(0);
    card.scale.setScalar(1);
    rise(0);
    card.visible = true;
    await Promise.all([away, stage.move(720, rise)]);
    phone.visible = false;
  }

  async function play() {
    if (busy) return;
    busy = true;
    await (thrown ? nextCard() : throwAway());
    thrown = !thrown;
    waited = 0;
    busy = false;
  }

  stage.onFrame((_, seconds) => {
    if (busy) return;
    waited += seconds;
    if (thrown) phone.rotation.y = -0.22 + Math.sin(waited * 1.1) * 0.12;
    else card.rotation.set(Math.sin(waited * 1.2) * 0.07, Math.sin(waited * 0.9) * 0.12, -0.07 + Math.sin(waited * 0.7) * 0.02);
    // A moment to read the paper, a moment to look at the full card, and on it goes.
    if (waited > (thrown ? 2.6 : 1.5) && !calm()) void play();
  });
  onStar('waiting');
  stage.start();

  return {
    speak(lang) {
      words = TEXTS[lang];
      print.draw();
      screen.draw();
      stage.resize();
    },
    dispose: () => stage.dispose(),
  };
}
