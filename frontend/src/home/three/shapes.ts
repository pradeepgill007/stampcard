// Materials, simple shapes and textures that the things in the 3D scenes are made of.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GIFT } from '../draw';
import type { Point } from './stage';

const materials = new Map<string, THREE.MeshStandardMaterial>();

/** A material. The same values give the same one again, so that `bake` can join what looks alike. */
export function mat(color: string, roughness = 0.55, more: THREE.MeshPhysicalMaterialParameters = {}) {
  const key = JSON.stringify([color, roughness, more]);
  let material = materials.get(key);
  if (!material) {
    const Kind = more.clearcoat ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
    material = new Kind({ color, roughness, ...more });
    materials.set(key, material);
  }
  return material;
}

/** A thing with its place and turn. It throws a shadow unless told otherwise. */
export function mesh<M extends THREE.Material>(
  geometry: THREE.BufferGeometry,
  material: M,
  { at, turn, shadow = true }: { at?: Point; turn?: Point; shadow?: boolean } = {},
) {
  const thing = new THREE.Mesh(geometry, material);
  if (at) thing.position.set(...at);
  if (turn) thing.rotation.set(...turn);
  thing.castShadow = shadow;
  thing.receiveShadow = true;
  return thing;
}

export function group(...things: THREE.Object3D[]) {
  const all = new THREE.Group();
  if (things.length) all.add(...things);
  return all;
}

export const box = (width: number, height: number, depth: number, radius = 0.08) =>
  new RoundedBoxGeometry(width, height, depth, 3, Math.min(radius, Math.min(width, height, depth) / 2 - 1e-3));
export const ball = (radius: number, around = 28, down = 20) => new THREE.SphereGeometry(radius, around, down);
export const cylinder = (top: number, bottom: number, height: number, around = 40) =>
  new THREE.CylinderGeometry(top, bottom, height, around);
export const capsule = (radius: number, length: number) => new THREE.CapsuleGeometry(radius, length, 6, 18);
export const ring = (radius: number, thick: number, arc = Math.PI * 2) =>
  new THREE.TorusGeometry(radius, thick, 14, 44, arc);
export const tube = (points: Point[], radius: number, along = 24) =>
  new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))),
    along,
    radius,
    10,
  );

/** A shape turned on a wheel. Its points are [radius, height, how round the corner is]. */
export function lathe(points: [number, number, number?][]) {
  const corners = points.map(([x, y]) => new THREE.Vector2(x, y));
  const outline = corners.flatMap((corner, i) => {
    const round = points[i][2] ?? 0;
    const before = corners[i - 1];
    const after = corners[i + 1];
    if (!round || !before || !after) return [corner];
    const from = before.clone().sub(corner);
    const to = after.clone().sub(corner);
    const size = Math.min(round, from.length() * 0.49, to.length() * 0.49);
    from.setLength(size).add(corner);
    to.setLength(size).add(corner);
    return new THREE.QuadraticBezierCurve(from, corner, to).getPoints(6);
  });
  return new THREE.LatheGeometry(outline, 44);
}

export function roundRect(width: number, height: number, radius: number) {
  const x = width / 2;
  const y = height / 2;
  const quarter = Math.PI / 2;
  const shape = new THREE.Shape();
  shape.absarc(x - radius, radius - y, radius, -quarter, 0);
  shape.absarc(x - radius, y - radius, radius, 0, quarter);
  shape.absarc(radius - x, y - radius, radius, quarter, 2 * quarter);
  shape.absarc(radius - x, radius - y, radius, 2 * quarter, 3 * quarter);
  return shape;
}

/** Gives a flat shape a depth, with rounded edges. Its middle stays at z = 0. */
export function extrude(shape: THREE.Shape | THREE.Shape[], depth: number, edge = 0.03, steps = 4, curve = 14) {
  const inner = Math.max(1e-3, depth - edge * 2);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: inner,
    bevelSize: edge,
    bevelThickness: edge,
    bevelOffset: -edge,
    bevelSegments: steps,
    curveSegments: curve,
  });
  return geometry.translate(0, 0, -(depth - edge * 2) / 2);
}

/** A flat shape whose texture fills a box of `width` x `height`. */
export function face(shape: THREE.Shape, width: number, height: number) {
  const geometry = new THREE.ShapeGeometry(shape, 14);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, position.getX(i) / width + 0.5, position.getY(i) / height + 0.5);
  }
  return geometry;
}

/** The gift of the logo as a solid shape, `size` wide, around its middle. */
export function giftShape(size: number, depth: number) {
  const scale = size / 24;
  const point = (x: number, y: number) => [(x - 16) * scale, (16 - y) * scale] as const;
  const outline = new THREE.ShapePath();
  for (const [, command, values] of GIFT.matchAll(/([MLQC])([^MLQCZ]*)/g)) {
    const [a, b, c, d, e, f] = (values.match(/-?[\d.]+/g) ?? []).map(Number);
    if (command === 'M') outline.moveTo(...point(a, b));
    else if (command === 'L') outline.lineTo(...point(a, b));
    else if (command === 'Q') outline.quadraticCurveTo(...point(a, b), ...point(c, d));
    else outline.bezierCurveTo(...point(a, b), ...point(c, d), ...point(e, f));
  }
  return extrude(outline.toShapes(false), depth, Math.min(0.03, depth / 3) * Math.min(1, size), 3, 10);
}

/** Random numbers that are the same every time. */
export function dice(seed: number) {
  let value = seed;
  return () => (value = (value * 16807) % 2147483647) / 2147483647;
}

/** A texture that is drawn on a canvas. `draw` can be called again when what it shows has changed. */
export function drawing(
  width: number,
  height: number,
  paint: (pen: CanvasRenderingContext2D, width: number, height: number) => void,
) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const pen = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const draw = () => {
    pen.clearRect(0, 0, width, height);
    paint(pen, width, height);
    texture.needsUpdate = true;
  };
  return { texture, draw };
}
