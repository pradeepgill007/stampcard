import * as THREE from 'three';
import type { SceneHandle } from '../Scene';
import * as models from '../three/models';
import { ball, group, mesh } from '../three/shapes';
import { type Pointer, Stage } from '../three/stage';

interface Bubble {
  all: THREE.Group;
  film: THREE.Group;
  thing: THREE.Group;
  /** The size of the thing inside, so that it fits into a bubble of radius 1. */
  fits: number;
  radius: number;
  /** Shifts its movements against those of the others. */
  phase: number;
  /** How fast it rises. */
  lift: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  /** Seconds since it popped; null while it is whole. */
  popped: number | null;
  /** 0 when it is new, 1 when it has its full size. */
  grown: number;
}

/** What floats in the bubbles, and how big each one is. */
const THINGS: [() => THREE.Group, number][] = [
  [models.cup, 0.62],
  [models.croissant, 0.55],
  [models.flowers, 0.66],
  [models.iceCream, 0.52],
  [models.donut, 0.46],
  [models.gift, 0.6],
  [models.cupcake, 0.48],
  [models.heart, 0.4],
  [models.star, 0.36],
];
/** Where the bubbles are at the start, from the middle (0) to the edges (1 and -1). */
const ON_PHONES = [[-0.62, 0.36], [0.6, 0.2], [0.1, -0.52], [-0.55, -0.36], [0.72, -0.28], [0.02, 0.24], [-0.7, 0.02], [0.45, 0.42], [-0.12, -0.02]];
const ON_COMPUTERS = [[0.2, -0.3], [0.86, 0.5], [0.5, 0.66], [0.72, -0.62], [0.32, 0.3], [0.9, -0.15], [0.05, 0.62], [0.36, -0.75], [0.62, 0.1]];

/** The soap film: a clear skin and a rim that shimmers in the colors of the rainbow. */
function makeFilm() {
  const sphere = ball(1, 40, 28);
  const skin = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    roughness: 0.02,
    transparent: true,
    opacity: 0.24,
    iridescence: 1,
    iridescenceIOR: 1.35,
    iridescenceThicknessRange: [180, 520],
    clearcoat: 1,
    envMapIntensity: 2.2,
    depthWrite: false,
  });
  const rim = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        vec4 place = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vView = normalize(-place.xyz);
        gl_Position = projectionMatrix * place;
      }`,
    fragmentShader: `
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        float edge = pow(1.0 - max(dot(normalize(vNormal), normalize(vView)), 0.0), 2.6);
        vec3 shift = vec3(0.0, 0.33, 0.67) + vNormal.y * 0.55 + vNormal.x * 0.35 + edge * 0.6;
        vec3 rainbow = 0.5 + 0.5 * cos(6.283 * shift);
        gl_FragColor = vec4(mix(vec3(1.0), rainbow, 0.5), edge * 0.85);
      }`,
  });
  return () => {
    const film = group(mesh(sphere, skin, { shadow: false }), mesh(sphere, rim, { shadow: false }));
    film.children.forEach((part, i) => {
      part.receiveShadow = false;
      part.renderOrder = 2 + i;
    });
    return film;
  };
}

/** Soap bubbles that rise, dodge the finger and pop on a tap. */
export async function bubbles(host: HTMLElement, onPop: () => void): Promise<SceneHandle> {
  let pointer: Pointer | null = null;
  /** Half the width and the height of what can be seen. */
  let side = 2;
  let height = 4;

  const stage = new Stage(host, {
    fov: 24,
    sunAt: [-4, 8, 8],
    sun: 1.7,
    sky: 1.5,
    room: 0.9,
    shadows: 7,
    onMove: (e) => (pointer = e),
    onUp: () => (pointer = null),
    onTap(e) {
      const hit = stage.pick(e);
      if (hit !== null) pop(all[hit]);
    },
  });
  stage.cursor = 'pointer';

  const film = makeFilm();
  const all = THINGS.map(([make, radius], i): Bubble => {
    const model = models.bake(make());
    for (const part of model.children) part.castShadow = false;
    const box = new THREE.Box3().setFromObject(model);
    model.position.sub(box.getCenter(new THREE.Vector3()));
    const thing = group(model);
    const skin = film();
    const bubble = group(thing, skin);
    bubble.userData.hit = i;
    stage.root.add(bubble);
    return {
      all: bubble,
      film: skin,
      thing,
      fits: 1.28 / box.getSize(new THREE.Vector3()).length(),
      radius,
      phase: i * 1.7,
      lift: 0.16 + (i % 4) * 0.035,
      x: 0,
      y: 0,
      z: ((i % 3) - 1) * 0.5,
      vx: 0,
      vy: 0,
      popped: null,
      grown: 0,
    };
  });

  const drops = Array.from({ length: 24 }, () => {
    const white = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true });
    const drop = mesh(ball(0.035, 8, 6), white, { shadow: false });
    drop.visible = false;
    stage.root.add(drop);
    return { drop, speed: new THREE.Vector3(), life: 0 };
  });
  let nextDrop = 0;

  function pop(bubble: Bubble) {
    if (bubble.popped !== null) return;
    bubble.popped = 0;
    bubble.vy = 1.4;
    bubble.film.visible = false;
    for (let i = 0; i < 9; i++) {
      const entry = drops[nextDrop++ % drops.length];
      const x = Math.cos((i / 9) * Math.PI * 2);
      const y = Math.sin((i / 9) * Math.PI * 2);
      entry.drop.position.set(bubble.x + x * bubble.radius, bubble.y + y * bubble.radius, bubble.z);
      entry.drop.visible = true;
      entry.speed.set(x * 1.8, y * 1.8 + 0.6, 0);
      entry.life = 1;
    }
    onPop();
  }
  function renew(bubble: Bubble) {
    // On computers the text stands on the left.
    const across = stage.wide ? 0.45 + Math.random() * 0.5 : Math.random() * 1.7 - 0.85;
    Object.assign(bubble, { x: across * side, y: -height - bubble.radius - Math.random(), vx: 0, vy: 0.3 });
    bubble.popped = null;
    bubble.grown = 0;
    bubble.film.visible = true;
    bubble.thing.scale.setScalar(bubble.fits);
  }

  let wasWide: boolean | null = null;
  stage.onResize = () => {
    height = stage.wide ? 2.8 : 3.7;
    stage.fit(0.01, height * 2);
    side = (height * stage.width) / stage.height;
    if (wasWide === stage.wide) return;
    wasWide = stage.wide;
    all.forEach((bubble, i) => {
      const [x, y] = (stage.wide ? ON_COMPUTERS : ON_PHONES)[i];
      renew(bubble);
      bubble.x = x * side;
      bubble.y = y * height;
    });
  };

  /** Pushes a bubble away from a point that is closer than `reach`. */
  function dodge(bubble: Bubble, from: { x: number; y: number }, reach: number, force: number) {
    const dx = bubble.x - from.x;
    const dy = bubble.y - from.y;
    const distance = Math.hypot(dx, dy) || 1;
    if (distance >= reach) return;
    bubble.vx += (dx / distance) * (reach - distance) * force;
    bubble.vy += (dy / distance) * (reach - distance) * force;
  }
  /** The bubble is gone, and the thing falls down. */
  function fall(bubble: Bubble, popped: number, seconds: number) {
    bubble.popped = popped + seconds;
    bubble.vy -= 9 * seconds;
    bubble.y += bubble.vy * seconds;
    bubble.thing.rotation.z += seconds * 2;
    const jump = Math.sin(Math.min(1, bubble.popped * 6) * Math.PI) * 0.35;
    bubble.thing.scale.setScalar(bubble.fits * (1 + jump));
    if (bubble.y < -height - 1.4) renew(bubble);
  }
  function float(bubble: Bubble, time: number, seconds: number) {
    const { phase } = bubble;
    bubble.grown = Math.min(1, bubble.grown + seconds * 2);
    bubble.vy += (bubble.lift - bubble.vy) * seconds;
    bubble.vx += (Math.sin(time * 0.7 + phase) * 0.16 - bubble.vx) * seconds * 1.4;
    if (pointer) dodge(bubble, stage.spot(pointer), 1.3, 9 * seconds);
    for (const other of all) {
      if (other !== bubble && other.popped === null) {
        dodge(bubble, other, bubble.radius + other.radius, 5 * seconds);
      }
    }
    if (Math.abs(bubble.x) > side - bubble.radius) bubble.vx -= Math.sign(bubble.x) * seconds * 2;
    bubble.x += bubble.vx * seconds;
    bubble.y += bubble.vy * seconds;
    if (bubble.y > height + bubble.radius) renew(bubble);
    bubble.thing.rotation.set(
      0.3 + Math.sin(time * 0.6 + phase) * 0.2,
      time * 0.5 + phase,
      Math.sin(time * 0.8 + phase) * 0.15,
    );
  }

  stage.onFrame((time, seconds) => {
    for (const bubble of all) {
      if (bubble.popped === null) float(bubble, time, seconds);
      else fall(bubble, bubble.popped, seconds);
      const wobble = Math.sin(time * 2.4 + bubble.phase) * 0.025;
      bubble.film.scale.set(1 + wobble, 1 - wobble, 1);
      bubble.all.position.set(bubble.x, bubble.y, bubble.z);
      bubble.all.scale.setScalar(bubble.radius * (0.3 + 0.7 * bubble.grown));
    }
    for (const entry of drops) {
      if (entry.life <= 0) continue;
      entry.life -= seconds * 2;
      entry.speed.y -= 3 * seconds;
      entry.drop.position.addScaledVector(entry.speed, seconds);
      entry.drop.material.opacity = Math.max(0, entry.life);
      entry.drop.visible = entry.life > 0;
    }
  });
  stage.start();
  return { dispose: () => stage.dispose() };
}
