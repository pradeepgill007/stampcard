import * as THREE from 'three';
import { buzz, calm, once } from '../motion';
import type { SceneHandle } from '../Scene';
import { type Shop, SHOPS } from '../shops';
import * as models from '../three/models';
import { group } from '../three/shapes';
import { type Pointer, Stage } from '../three/stage';

export interface ToysScene extends SceneHandle {
  /** Throws everything up in the air. */
  mix: () => void;
}

interface Toy {
  thing: THREE.Group;
  /** The part that turns around when the toy is chosen. */
  inner: THREE.Object3D;
  radius: number;
  shop?: Shop;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  scale: number;
}

/** What goes into the box: how to make it, its radius there, and how far it leans towards the viewer. */
const FROM_SHOPS: Record<Shop['model'], [() => THREE.Group, number, number]> = {
  cup: [() => models.cup('#fff7ee'), 0.72, 0.55],
  croissant: [models.croissant, 0.66, 0.9],
  scissors: [models.scissors, 0.72, 0],
  flowers: [models.flowers, 0.78, 0.3],
  icecream: [models.iceCream, 0.72, 0.2],
  pizza: [models.pizza, 0.68, 1.25],
  polish: [models.nailPolish, 0.66, 0.2],
  bone: [models.bone, 0.66, 0.3],
};
const MORE: [() => THREE.Group, number, number][] = [
  [models.donut, 0.56, 0.95],
  [() => models.star('#ffd84d'), 0.5, 0],
  [models.heart, 0.52, 0],
  [models.gift, 0.6, 0.4],
  [models.cupcake, 0.56, 0.3],
  [models.burger, 0.56, 0.35],
];

function makeToy(id: number, [make, radius, lean]: [() => THREE.Group, number, number], shop?: Shop): Toy {
  const model = models.bake(make());
  for (const part of model.children) {
    if (!(part instanceof THREE.Mesh)) continue;
    part.material = (part.material as THREE.MeshStandardMaterial).clone();
    Object.assign(part.material, { roughness: 0.42, metalness: 0, clearcoat: 0 });
  }
  model.rotation.x = lean;
  const middle = group(model);
  const box = new THREE.Box3().setFromObject(middle);
  const size = box.getSize(new THREE.Vector3());
  middle.position.sub(box.getCenter(new THREE.Vector3()));
  const inner = group(middle);
  inner.scale.setScalar((radius * 2.15) / Math.max(size.x, size.y));
  const thing = group(inner);
  thing.userData.hit = id;
  return { thing, inner, radius, shop, x: 0, y: 0, z: 0, vx: 0, vy: 0, angle: 0, spin: 0, scale: 1 };
}

/** A box of toys. They can be tossed around, and a tap on a thing from a shop holds it up. */
export async function toys(host: HTMLElement, onChoose: (shop: Shop | null) => void): Promise<ToysScene> {
  let chosen: Toy | null = null;
  let held: Toy | null = null;
  let pointer = { x: 0, y: 0 };
  /** Half the width of the box, its floor, and the place of the chosen toy. */
  let wall = 2.2;
  let ground = -3;
  let place = { x: 0, y: 0.6 };

  const under = (e: Pointer) => {
    const hit = stage.pick(e);
    return hit === null ? null : all[hit];
  };
  const stage = new Stage(host, {
    fov: 16,
    sunAt: [-4, 9, 9],
    sun: 2.2,
    ground: '#bfe08f',
    shadows: 8,
    onDown(e) {
      const toy = under(e);
      held = toy === chosen ? null : toy;
      pointer = stage.spot(e);
    },
    onMove: (e) => (pointer = stage.spot(e)),
    onUp: () => (held = null),
    onTap(e) {
      const toy = under(e);
      choose(toy?.shop && toy !== chosen ? toy : null);
    },
  });

  const all = SHOPS.map((shop, i) => makeToy(i, FROM_SHOPS[shop.model], shop));
  all.push(...MORE.map((entry, i) => makeToy(SHOPS.length + i, entry)));
  stage.root.add(...all.map((toy) => toy.thing));
  const floor = stage.floor(0, '#3b5a20', 0.2);

  function choose(toy: Toy | null) {
    if (toy === chosen) return;
    if (chosen) {
      chosen.vy = 3;
      chosen.vx = Math.random() * 4 - 2;
    }
    chosen = toy;
    onChoose(toy?.shop ?? null);
    buzz(10);
  }

  stage.onResize = () => {
    const height = stage.wide ? 3.3 : 4.5;
    stage.fit(0.01, height * 2, [0, 0.1, 1]);
    wall = (height * stage.width) / stage.height;
    ground = -height + (108 / stage.height) * height * 2;
    floor.position.y = ground;
    place = { x: 0, y: stage.wide ? 0.15 : 0.7 };
  };

  // A quick swipe up or down scrolls the page, also when it starts on a toy. A sideways move or a short hold takes
  // the toy along.
  let touch: { x: number; y: number; at: number; mine?: boolean } | null = null;
  stage.on(
    'touchstart',
    (e) => {
      const [finger] = e.touches;
      touch = under(finger) ? { x: finger.clientX, y: finger.clientY, at: e.timeStamp } : null;
    },
    true,
  );
  stage.on(
    'touchmove',
    (e) => {
      if (!touch) return;
      const [finger] = e.touches;
      const isSideways = Math.abs(finger.clientX - touch.x) > Math.abs(finger.clientY - touch.y);
      touch.mine ??= isSideways || e.timeStamp - touch.at > 180;
      if (touch.mine && e.cancelable) e.preventDefault();
    },
    false,
  );

  function moveToy(toy: Toy, seconds: number) {
    if (toy === held) {
      toy.vx = (pointer.x - toy.x) * 13;
      toy.vy = (pointer.y - toy.y) * 13;
    } else if (toy === chosen) {
      const upright = Math.atan2(Math.sin(toy.angle), Math.cos(toy.angle));
      toy.vx += ((place.x - toy.x) * 90 - toy.vx * 13) * seconds;
      toy.vy += ((place.y - toy.y) * 90 - toy.vy * 13) * seconds;
      toy.spin += (-upright * 70 - toy.spin * 11) * seconds;
    } else {
      toy.vy -= 17 * seconds;
    }
    const speed = Math.hypot(toy.vx, toy.vy);
    if (speed > 22) {
      toy.vx *= 22 / speed;
      toy.vy *= 22 / speed;
    }
    toy.x += toy.vx * seconds;
    toy.y += toy.vy * seconds;
    toy.angle += toy.spin * seconds;
    toy.spin *= 1 - 1.2 * seconds;
    if (toy === chosen) return;

    const side = wall - toy.radius;
    if (Math.abs(toy.x) > side) {
      toy.vx = -Math.sign(toy.x) * Math.abs(toy.vx) * 0.4;
      toy.x = Math.sign(toy.x) * side;
    }
    if (toy.y < ground + toy.radius) {
      toy.y = ground + toy.radius;
      if (toy.vy < 0) toy.vy *= toy.vy < -1.2 ? -0.32 : 0;
      toy.spin += (-toy.vx / toy.radius - toy.spin) * 0.12;
      toy.vx *= 1 - 1.6 * seconds;
    }
  }

  /** Pushes two toys apart that touch. The one in the hand hardly gives way. */
  function bump(a: Toy, b: Toy) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const distance = Math.hypot(dx, dy) || 1e-3;
    const overlap = a.radius + b.radius - distance;
    if (overlap <= 0) return;
    const nx = dx / distance;
    const ny = dy / distance;
    const lightA = a === held ? 0.05 : 1;
    const lightB = b === held ? 0.05 : 1;
    const share = 1 / (lightA + lightB);
    const push = Math.max(0, overlap - 0.01) * 0.55 * share;
    a.x -= nx * push * lightA;
    a.y -= ny * push * lightA;
    b.x += nx * push * lightB;
    b.y += ny * push * lightB;

    const meet = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
    if (meet >= 0) return;
    const kick = -meet * (meet < -1.5 ? 1.28 : 1) * share;
    a.vx -= nx * kick * lightA;
    a.vy -= ny * kick * lightA;
    b.vx += nx * kick * lightB;
    b.vy += ny * kick * lightB;
    const rub = (b.vx - a.vx) * -ny + (b.vy - a.vy) * nx;
    a.spin += rub * 0.05;
    b.spin += rub * 0.05;
    a.vx -= ny * rub * 0.03;
    b.vx += ny * rub * 0.03;
  }

  // The toys wait above the screen until the section is in view.
  let waiting = !calm();
  const callOff = once(host, 0, () => (waiting = false));
  stage.onFrame((time, seconds) => {
    for (let round = 0; round < 3 && !waiting; round++) {
      for (const toy of all) moveToy(toy, seconds / 3);
      const loose = all.filter((toy) => toy !== chosen);
      loose.forEach((toy, i) => loose.slice(i + 1).forEach((other) => bump(toy, other)));
    }
    for (const toy of all) {
      const isChosen = toy === chosen;
      toy.z += ((isChosen ? 2.6 : 0) - toy.z) * 0.14;
      toy.scale += ((isChosen ? 1.62 : 1) - toy.scale) * 0.14;
      toy.thing.position.set(toy.x, toy.y, toy.z);
      toy.thing.rotation.z = toy.angle;
      toy.thing.scale.setScalar(toy.scale);
      toy.inner.rotation.y = isChosen ? Math.sin(time * 1.4) * 0.8 : toy.inner.rotation.y * 0.9;
    }
  });

  stage.resize();
  const top = stage.wide ? 3.3 : 4.5;
  all.forEach((toy, i) => {
    toy.x = (((i * 7) % 5) - 2) * (wall / 2.9) + Math.random() * 0.3;
    toy.y = top + 1 + Math.floor(i / 2) * 1.05;
    toy.vx = Math.random() * 2 - 1;
    toy.angle = Math.random() * 2 - 1;
    toy.spin = Math.random() * 3 - 1.5;
  });
  onChoose(null);
  stage.start();

  return {
    mix() {
      choose(null);
      for (const toy of all) {
        toy.vx = Math.random() * 10 - 5;
        toy.vy = 7 + Math.random() * 5;
        toy.spin = Math.random() * 10 - 5;
      }
    },
    dispose() {
      callOff();
      stage.dispose();
    },
  };
}
