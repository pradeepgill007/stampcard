// The things in the 3D scenes. Every function gives a new one.
import * as THREE from 'three';
import { GREEN, YELLOW } from '../draw';
import {
  ball,
  box,
  capsule,
  cylinder,
  dice,
  drawing,
  extrude,
  face,
  giftShape,
  group,
  lathe,
  mat,
  mesh,
  ring,
  roundRect,
  tube,
} from './shapes';
import type { Point } from './stage';

const LEAF = '#3f9b62';
/** Lies down: turns what stands along y towards the viewer. */
const FLAT: Point = [Math.PI / 2, 0, 0];

/* ---------- the phone and the card ---------- */

/** A phone, 1.6 x 3.3, around its middle. The first four parts are body, frame, screen and camera. */
export function phone(map: THREE.Texture) {
  const [width, height, depth] = [1.6, 3.3, 0.17];
  const front = depth / 2;
  const dark = '#16202b';
  const radius = width * 0.17;
  const side = mat('#ffffff', 0.3);
  const all = group(
    mesh(extrude(roundRect(width, height, radius), depth, 0.05, 5, 6), mat('#ffffff', 0.28, { metalness: 0.15 })),
    mesh(face(roundRect(width - 0.05, height - 0.05, radius - 0.025), width, height), mat(dark, 0.25), {
      at: [0, 0, front + 0.001],
      shadow: false,
    }),
    mesh(
      face(roundRect(width - 0.15, height - 0.15, radius - 0.07), width - 0.15, height - 0.15),
      new THREE.MeshBasicMaterial({ map, toneMapped: false }),
      { at: [0, 0, front + 0.004], shadow: false },
    ),
    mesh(face(roundRect(width * 0.27, 0.085, 0.042), 1, 1), mat(dark, 0.3), {
      at: [0, height / 2 - 0.2, front + 0.006],
      shadow: false,
    }),
    mesh(box(0.03, 0.34, 0.07, 0.014), side, { at: [-width / 2 - 0.006, 0.75, 0] }),
    mesh(box(0.03, 0.34, 0.07, 0.014), side, { at: [-width / 2 - 0.006, 0.3, 0] }),
    mesh(box(0.03, 0.46, 0.07, 0.014), side, { at: [width / 2 + 0.006, 0.55, 0] }),
  );
  for (const y of [height / 2 - 0.34, height / 2 - 0.72]) {
    const x = width / 2 - 0.32;
    all.add(
      mesh(cylinder(0.15, 0.15, 0.05), mat(dark, 0.2), { at: [x, y, -front - 0.02], turn: FLAT }),
      mesh(cylinder(0.07, 0.07, 0.06), mat('#3a5a78', 0.1), { at: [x, y, -front - 0.025], turn: FLAT }),
    );
  }
  return all;
}

/** A plastic card, 3.42 x 2.14, with a picture on the front. */
export function plasticCard(map: THREE.Texture) {
  const [width, height, depth, radius] = [3.42, 2.14, 0.045, 0.17];
  return group(
    mesh(extrude(roundRect(width, height, radius), depth, depth / 3, 4, 6), mat('#ffffff', 0.5)),
    mesh(
      face(roundRect(width - 0.03, height - 0.03, radius - 0.015), width - 0.03, height - 0.03),
      new THREE.MeshStandardMaterial({ map, roughness: 0.5 }),
      { at: [0, 0, depth / 2 + 0.002], shadow: false },
    ),
  );
}

/* ---------- things from shops, standing on y = 0 ---------- */

export function cup(color = '#ffffff') {
  const china = mat(color, 0.35);
  const heart = new THREE.Shape();
  heart.moveTo(0, -0.3);
  heart.bezierCurveTo(-0.55, 0.05, -0.22, 0.42, 0, 0.16);
  heart.bezierCurveTo(0.22, 0.42, 0.55, 0.05, 0, -0.3);
  return group(
    mesh(
      lathe([[0, 0], [0.42, 0, 0.1], [0.7, 0.5, 0.35], [0.74, 1, 0.03], [0.67, 1, 0.03], [0.62, 0.5, 0.3], [0.3, 0.12, 0.1], [0, 0.12]]),
      china,
    ),
    mesh(cylinder(0.655, 0.65, 0.02), mat('#7a4a2b', 0.35), { at: [0, 0.86, 0] }),
    mesh(new THREE.ShapeGeometry(heart, 16), mat('#f3dfc4', 0.5), {
      at: [0, 0.873, 0],
      turn: [-Math.PI / 2, 0, 0.3],
      shadow: false,
    }),
    mesh(ring(0.26, 0.075, Math.PI * 1.25), china, { at: [0.76, 0.56, 0], turn: [0, 0, -Math.PI * 0.62] }),
  );
}

export function paperCup(sleeve: string) {
  return group(
    mesh(lathe([[0, 0], [0.46, 0, 0.05], [0.66, 1.62, 0.03], [0, 1.62]]), mat('#ffffff', 0.55)),
    mesh(lathe([[0.5, 0.42], [0.53, 0.42, 0.02], [0.62, 1.16, 0.02], [0.59, 1.16]]), mat(sleeve, 0.75)),
    mesh(
      lathe([[0, 1.6], [0.71, 1.6, 0.03], [0.71, 1.7, 0.04], [0.63, 1.72, 0.03], [0.6, 1.9, 0.06], [0, 1.9]]),
      mat('#2f3a3a', 0.4),
    ),
    mesh(giftShape(0.5, 0.03), mat(YELLOW, 0.5), { at: [0, 0.8, 0.585], turn: [-0.12, 0, 0] }),
  );
}

export function croissant() {
  const all = group();
  const rolls = 9;
  for (let i = 0; i < rolls; i++) {
    const u = i / (rolls - 1) - 0.5;
    const angle = u * 2.7;
    const size = 0.17 + 0.3 * Math.cos(u * 2.75) ** 1.1;
    const roll = mesh(ball(1, 22, 16), mat(i % 2 ? '#e8a44e' : '#c97a2b', 0.5), {
      at: [Math.sin(angle) * 0.88, size * 0.86, 0.38 - Math.cos(angle) * 0.88],
      turn: [0, -angle, 0],
    });
    roll.scale.set(size * 0.74, size * 0.9, size * 1.02);
    all.add(roll);
  }
  return all;
}

export function donut() {
  const icing = mesh(ring(0.6, 0.325), mat('#f58fb0', 0.35), { at: [0, 0.37, 0], turn: FLAT });
  icing.scale.z = 0.92;
  const all = group(mesh(ring(0.6, 0.32), mat('#e3a857', 0.6), { at: [0, 0.32, 0], turn: FLAT }), icing);
  const colors = ['#ffffff', YELLOW, '#5cc8c0', '#7c6cf0'];
  const random = dice(7);
  for (let i = 0; i < 26; i++) {
    const around = random() * 6.28;
    const across = (random() - 0.5) * 1.7;
    const far = 0.6 + Math.sin(across) * 0.3;
    all.add(
      mesh(capsule(0.022, 0.09), mat(colors[i % colors.length], 0.5), {
        at: [Math.cos(around) * far, 0.37 + Math.cos(across) * 0.305, Math.sin(around) * far],
        turn: [Math.PI / 2 - 0.2, random() * 3, random() * 3],
        shadow: false,
      }),
    );
  }
  return all;
}

export function iceCream() {
  const waffle = drawing(256, 256, (pen, size) => {
    pen.fillStyle = '#dc9b55';
    pen.fillRect(0, 0, size, size);
    pen.strokeStyle = '#b87333';
    pen.lineWidth = 7;
    for (let x = -size; x < size * 2; x += 32) {
      pen.beginPath();
      pen.moveTo(x + 128, size);
      pen.lineTo(x, 0);
      pen.lineTo(x - 128, size);
      pen.stroke();
    }
  });
  waffle.draw();
  const all = group(
    mesh(
      lathe([[0, 0], [0.06, 0.02, 0.03], [0.5, 1.3, 0.03], [0, 1.3]]),
      new THREE.MeshStandardMaterial({ map: waffle.texture, roughness: 0.7 }),
    ),
    mesh(box(0.14, 0.75, 0.05, 0.02), mat('#d98f45', 0.6), { at: [0.32, 2.35, -0.1], turn: [0, 0, -0.35] }),
  );
  for (const [color, x, y, z, radius] of [
    ['#f9a8c4', -0.26, 1.55, 0.06, 0.42],
    ['#fff3d6', 0.3, 1.57, -0.02, 0.41],
    ['#8fdcc6', 0.02, 2.02, 0.04, 0.42],
  ] as const) {
    all.add(
      mesh(ball(radius), mat(color, 0.5), { at: [x, y, z] }),
      mesh(ring(radius * 0.88, radius * 0.17), mat(color, 0.5), { at: [x, y - radius * 0.36, z], turn: FLAT }),
    );
  }
  return all;
}

export function scissors() {
  const grip = mat('#1f6feb', 0.4);
  const all = group(mesh(cylinder(0.085, 0.085, 0.2), mat('#aeb9c4', 0.3), { at: [0, 0.12, 0], turn: FLAT }));
  for (const side of [-1, 1]) {
    const shape = new THREE.Shape();
    shape.moveTo(-0.09, 0);
    shape.lineTo(0.1, 0);
    shape.lineTo(0.1, 1.2);
    shape.quadraticCurveTo(0.08, 1.5, -0.05, 1.62);
    shape.lineTo(-0.09, 1.5);
    const blade = mesh(extrude(shape, 0.07, 0.018, 2), mat('#e3e9ef', 0.22, { metalness: 0.45 }), {
      at: [0, 0, side * 0.036],
    });
    blade.scale.x = side;
    const half = group(
      blade,
      mesh(tube([[0, 0.08, 0], [side * -0.05, -0.3, 0], [side * -0.24, -0.62, 0]], 0.095), grip),
      mesh(ring(0.27, 0.095), grip, { at: [side * -0.36, -0.9, 0] }),
    );
    half.rotation.z = side * 0.26;
    all.add(half);
  }
  return all;
}

export function flowers() {
  const all = group(
    mesh(
      lathe([[0, 0], [0.4, 0, 0.06], [0.56, 0.72, 0.03], [0.64, 0.72, 0.03], [0.64, 0.92, 0.04], [0.52, 0.92, 0.02], [0.5, 0.82], [0, 0.82]]),
      mat('#f0896b', 0.7),
    ),
  );
  const blossoms = [
    { at: [-0.34, 1.75, 0.08], petal: '#f472a6', heart: '#fbbf24' },
    { at: [0.36, 1.62, 0.14], petal: '#ffffff', heart: '#fbbf24' },
    { at: [0.04, 2.12, -0.12], petal: YELLOW, heart: '#f59e0b' },
  ];
  blossoms.forEach(({ at: [x, y, z], petal, heart }, i) => {
    const blossom = group(mesh(ball(0.15), mat(heart, 0.6), { at: [0, 0, 0.07] }));
    for (let k = 0; k < 7; k++) {
      const angle = (k / 7) * Math.PI * 2;
      const leaf = mesh(ball(0.17, 16, 12), mat(petal, 0.6), { at: [Math.cos(angle) * 0.24, Math.sin(angle) * 0.24, 0] });
      leaf.scale.z = 0.5;
      blossom.add(leaf);
    }
    blossom.position.set(x, y, z);
    blossom.rotation.set(-0.35, x * 0.6, 0);
    const leaf = mesh(ball(0.2, 14, 10), mat(LEAF, 0.7), {
      at: [x * 1.05 + (i - 1) * 0.12, 1.16, 0.12],
      turn: [0, 0, x > 0 ? 0.6 : -0.6],
    });
    leaf.scale.set(1.15, 0.36, 0.6);
    const stem = tube([[x * 0.3, 0.8, z * 0.4], [x * 0.7, 1.25, z], [x, y - 0.04, z]], 0.04, 14);
    all.add(mesh(stem, mat(LEAF, 0.7)), blossom, leaf);
  });
  return all;
}

export function pizza() {
  const slice = new THREE.Shape();
  slice.moveTo(0, -1);
  slice.lineTo(0.68, 0.72);
  slice.quadraticCurveTo(0, 1, -0.68, 0.72);
  slice.closePath();
  const crust = tube([[-0.7, 0.16, -0.7], [-0.36, 0.17, -0.84], [0, 0.17, -0.89], [0.36, 0.17, -0.84], [0.7, 0.16, -0.7]], 0.15);
  const all = group(
    mesh(extrude(slice, 0.16, 0.05), mat('#ffd166', 0.55), { at: [0, 0.1, 0], turn: [-Math.PI / 2, 0, 0] }),
    mesh(crust, mat('#d98f45', 0.6)),
  );
  for (const [x, z, radius] of [[-0.22, -0.42, 0.19], [0.24, -0.2, 0.18], [-0.04, 0.24, 0.16]]) {
    all.add(mesh(cylinder(radius, radius, 0.05, 24), mat('#d9402f', 0.5), { at: [x, 0.2, z] }));
  }
  for (const [x, z, angle] of [[0.3, -0.56, 0.4], [-0.28, -0.04, 1.6], [0.03, -0.12, 2.4]]) {
    const leaf = mesh(ball(0.09, 12, 8), mat(LEAF, 0.6), { at: [x, 0.21, z], turn: [0, angle, 0] });
    leaf.scale.set(1.5, 0.3, 0.8);
    all.add(leaf);
  }
  return all;
}

export function burger() {
  const bun = mat('#dd9a45', 0.5);
  // The salad is a ring with waves.
  const salad = new THREE.TorusGeometry(0.7, 0.13, 10, 60);
  const { position } = salad.attributes;
  for (let i = 0; i < position.count; i++) {
    const wave = Math.sin(Math.atan2(position.getY(i), position.getX(i)) * 11) * 0.05;
    position.setZ(i, position.getZ(i) * 0.6 + wave);
  }
  salad.computeVertexNormals();
  const all = group(
    mesh(lathe([[0, 0], [0.78, 0, 0.14], [0.8, 0.26, 0.1], [0, 0.28]]), bun),
    mesh(salad, mat('#6fbf4b', 0.6), { at: [0, 0.36, 0], turn: FLAT }),
    mesh(cylinder(0.76, 0.76, 0.2), mat('#7c4a2d', 0.8), { at: [0, 0.52, 0] }),
    mesh(box(1.24, 0.06, 1.24, 0.03), mat('#ffc83d', 0.45), { at: [0, 0.65, 0], turn: [0, 0.78, 0] }),
    mesh(cylinder(0.74, 0.74, 0.09), mat('#e2493c', 0.5), { at: [0, 0.72, 0] }),
    mesh(lathe([[0, 0.76], [0.82, 0.76, 0.1], [0.8, 1.05, 0.25], [0.5, 1.36, 0.3], [0, 1.44]]), bun),
  );
  const random = dice(5);
  for (let i = 0; i < 16; i++) {
    const angle = random() * 6.28;
    const far = random() * 0.55;
    const seed = mesh(ball(0.035, 8, 6), mat('#fff0cf', 0.6), {
      at: [Math.cos(angle) * far, 1.43 - far * far * 0.55, Math.sin(angle) * far],
      turn: [0, angle, 0],
      shadow: false,
    });
    seed.scale.set(1.5, 0.6, 0.9);
    all.add(seed);
  }
  return all;
}

export function cupcake() {
  const cream = mat('#ffd3e0', 0.5);
  const paper = new THREE.MeshStandardMaterial({ color: '#5cc8c0', roughness: 0.7, flatShading: true });
  const all = group(
    mesh(new THREE.CylinderGeometry(0.62, 0.45, 0.66, 28, 1), paper, { at: [0, 0.33, 0] }),
    mesh(ball(0.4), cream, { at: [0, 0.95, 0] }),
    mesh(ball(0.19), mat('#e2374b', 0.25), { at: [0, 1.62, 0] }),
  );
  for (const [radius, thick, y] of [[0.52, 0.26, 0.78], [0.38, 0.24, 1.06], [0.21, 0.21, 1.31]]) {
    all.add(mesh(ring(radius, thick), cream, { at: [0, y, 0], turn: [Math.PI / 2 + 0.05, 0.05, 0] }));
  }
  return all;
}

export function nailPolish() {
  return group(
    mesh(
      lathe([[0, 0], [0.46, 0, 0.12], [0.5, 0.62, 0.22], [0.2, 0.86, 0.08], [0.2, 0.94], [0, 0.94]]),
      mat('#e0457b', 0.18, { clearcoat: 1 }),
    ),
    mesh(lathe([[0, 0.92], [0.24, 0.92, 0.02], [0.17, 1.86, 0.06], [0, 1.88]]), mat('#2f2a33', 0.35)),
  );
}

export function bone() {
  const chalk = mat('#fff3dc', 0.55);
  const all = group(mesh(capsule(0.16, 1), chalk, { at: [0, 0.26, 0], turn: [0, 0, Math.PI / 2] }));
  for (const x of [-0.6, 0.6]) for (const z of [-0.17, 0.17]) all.add(mesh(ball(0.24), chalk, { at: [x, 0.26, z] }));
  return all;
}

export function gift() {
  const [width, height, wall] = [2, 1.5, 0.1];
  const paper = mat(GREEN, 0.5);
  const ribbon = mat(YELLOW, 0.42);
  const all = group(mesh(box(width, wall, width, 0.04), paper, { at: [0, wall / 2, 0] }));
  for (let i = 0; i < 4; i++) {
    const side = group(
      mesh(box(width, height, wall, 0.05), paper, { at: [0, height / 2, (width - wall) / 2] }),
      mesh(box(width * 0.2, height - 0.01, 0.05, 0.02), ribbon, { at: [0, height / 2, width / 2 + 0.008] }),
    );
    side.rotation.y = (i * Math.PI) / 2;
    all.add(side);
  }
  const knot = mesh(ball(0.19), ribbon, { at: [0, 0.2, 0] });
  knot.scale.set(1, 0.85, 1.15);
  const bow = group(knot);
  for (const side of [-1, 1]) {
    const loop = mesh(ring(0.34, 0.115), ribbon, { at: [side * 0.44, 0.27, 0], turn: [0, 0, side * 0.42] });
    loop.scale.set(1.22, 0.78, 1.7);
    bow.add(
      loop,
      mesh(box(0.5, 0.07, 0.24, 0.03), ribbon, { at: [side * 0.36, 0.06, 0.24], turn: [0.1, side * -0.7, side * -0.1] }),
    );
  }
  bow.position.y = 0.4;
  const lid = group(
    mesh(box(width + 0.2, 0.4, width + 0.2, 0.09), paper, { at: [0, 0.2, 0] }),
    mesh(box(width * 0.2, 0.43, width + 0.24, 0.05), ribbon, { at: [0, 0.2, 0] }),
    mesh(box(width + 0.24, 0.43, width * 0.2, 0.05), ribbon, { at: [0, 0.2, 0] }),
    bow,
  );
  lid.position.y = height - 0.02;
  all.add(lid);
  return all;
}

export function star(color = YELLOW) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const angle = Math.PI / 2 + (i * Math.PI) / 5;
    const far = i % 2 ? 0.312 : 0.6;
    const point = [Math.cos(angle) * far, Math.sin(angle) * far] as const;
    if (i) shape.lineTo(...point);
    else shape.moveTo(...point);
  }
  shape.closePath();
  return group(mesh(extrude(shape, 0.2, 0.06), mat(color, 0.4)));
}

export function heart() {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.5);
  shape.bezierCurveTo(-0.95, 0.05, -0.55, 0.72, 0, 0.3);
  shape.bezierCurveTo(0.55, 0.72, 0.95, 0.05, 0, -0.5);
  return group(mesh(extrude(shape, 0.3, 0.09, 5), mat('#f4617f', 0.4)));
}

/* ---------- fewer things to draw ---------- */

/** Joins the parts of a finished thing by material, so that it is drawn much faster. */
export function bake(thing: THREE.Group) {
  thing.updateMatrixWorld(true);
  const toThing = thing.matrixWorld.clone().invert();
  const sets = new Map<string, THREE.Mesh<THREE.BufferGeometry, THREE.Material>[]>();
  thing.traverse((part) => {
    if (!(part instanceof THREE.Mesh)) return;
    const key = `${(part.material as THREE.Material).uuid} ${part.castShadow}`;
    sets.set(key, [...(sets.get(key) ?? []), part]);
  });
  thing.clear();

  for (const parts of sets.values()) {
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const corners: number[] = [];
    for (const { geometry, matrixWorld } of parts) {
      const matrix = toThing.clone().multiply(matrixWorld);
      const turn = new THREE.Matrix3().getNormalMatrix(matrix);
      const isMirrored = matrix.determinant() < 0;
      const { position, normal, uv } = geometry.attributes;
      const first = positions.length / 3;
      const v = new THREE.Vector3();
      for (let i = 0; i < position.count; i++) {
        v.fromBufferAttribute(position, i).applyMatrix4(matrix);
        positions.push(v.x, v.y, v.z);
        v.fromBufferAttribute(normal, i).applyMatrix3(turn).normalize();
        normals.push(v.x, v.y, v.z);
        uvs.push(uv.getX(i), uv.getY(i));
      }
      const corner = (i: number) => first + (geometry.index ? geometry.index.getX(i) : i);
      const count = geometry.index?.count ?? position.count;
      for (let i = 0; i < count; i += 3) {
        const [b, c] = isMirrored ? [2, 1] : [1, 2];
        corners.push(corner(i), corner(i + b), corner(i + c));
      }
      geometry.dispose();
    }
    const joined = new THREE.BufferGeometry();
    joined.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    joined.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    joined.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    joined.setIndex(corners);
    thing.add(mesh(joined, parts[0].material, { shadow: parts[0].castShadow }));
  }
  return thing;
}
