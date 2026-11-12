import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { getNoiseTexture, getSalmonTexture, getShadowTexture, getWoodTexture } from './textures';

export type DishId =
  | 'bruschetta'
  | 'burger'
  | 'pizza'
  | 'ramen'
  | 'sushi'
  | 'pasta'
  | 'brownie'
  | 'lemonade';

const TAU = Math.PI * 2;

type Vec3 = [number, number, number];

function mat(
  color: THREE.ColorRepresentation,
  options: THREE.MeshStandardMaterialParameters = {},
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.72, metalness: 0, ...options });
}

function add(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  position: Vec3 = [0, 0, 0],
  rotation: Vec3 = [0, 0, 0],
  scale: Vec3 = [1, 1, 1],
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.rotation.set(...rotation);
  mesh.scale.set(...scale);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function lathe(points: [number, number][], segments = 56): THREE.LatheGeometry {
  return new THREE.LatheGeometry(
    points.map(([x, y]) => new THREE.Vector2(x, y)),
    segments,
  );
}

function roundedCylinder(
  radiusTop: number,
  radiusBottom: number,
  height: number,
  bevel = 0.16,
  segments = 48,
): THREE.LatheGeometry {
  const b = Math.min(bevel, height * 0.44, radiusBottom * 0.85, radiusTop * 0.85);
  const points: THREE.Vector2[] = [new THREE.Vector2(0, 0), new THREE.Vector2(Math.max(0.001, radiusBottom - b), 0)];
  const steps = 5;
  for (let i = 1; i <= steps; i += 1) {
    const a = (i / steps) * (Math.PI / 2);
    points.push(new THREE.Vector2(radiusBottom - b + Math.sin(a) * b, b - Math.cos(a) * b));
  }
  points.push(new THREE.Vector2(radiusBottom, b));
  points.push(new THREE.Vector2(radiusTop, height - b));
  for (let i = 1; i <= steps; i += 1) {
    const a = (i / steps) * (Math.PI / 2);
    points.push(new THREE.Vector2(radiusTop - b + Math.cos(a) * b, height - b + Math.sin(a) * b));
  }
  points.push(new THREE.Vector2(0, height));
  return lathe(points.map((p): [number, number] => [p.x, p.y]), segments);
}

function ellipsoid(rx: number, ry: number, rz: number, width = 24, height = 16): THREE.SphereGeometry {
  const geometry = new THREE.SphereGeometry(1, width, height);
  geometry.scale(rx, ry, rz);
  return geometry;
}

function roundedBox(w: number, h: number, d: number, radius = 0.12, segments = 3): RoundedBoxGeometry {
  return new RoundedBoxGeometry(w, h, d, segments, Math.min(radius, Math.min(w, h, d) * 0.48));
}

function noisyEllipsoid(rx: number, ry: number, rz: number, amount = 0.05): THREE.SphereGeometry {
  const geometry = new THREE.SphereGeometry(1, 32, 24);
  const position = geometry.attributes.position;
  const vertex = new THREE.Vector3();
  for (let i = 0; i < position.count; i += 1) {
    vertex.fromBufferAttribute(position, i);
    const noise =
      1 +
      Math.sin(vertex.x * 7.1) * Math.cos(vertex.y * 6.3) * Math.sin(vertex.z * 8.7) * amount +
      (Math.random() - 0.5) * amount * 0.5;
    vertex.multiplyScalar(noise);
    position.setXYZ(i, vertex.x, vertex.y, vertex.z);
  }
  geometry.computeVertexNormals();
  geometry.scale(rx, ry, rz);
  return geometry;
}

function leafGeometry(length = 2.6, width = 1.9): THREE.ShapeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(width * 0.28, length * 0.45, width * 0.72, length * 0.72, length, length * 0.12);
  shape.bezierCurveTo(width * 0.74, -length * 0.5, width * 0.26, -length * 0.34, 0, 0);
  return new THREE.ShapeGeometry(shape, 10);
}

function addLeaf(
  parent: THREE.Object3D,
  material: THREE.Material,
  position: Vec3,
  rotationY = 0,
  scale = 1,
): THREE.Mesh {
  const geometry = leafGeometry();
  const leaf = add(parent, geometry, material, position, [-Math.PI / 2, 0, rotationY], [scale, scale, scale]);
  return leaf;
}

function buildBurger(): THREE.Group {
  const group = new THREE.Group();
  const noise = getNoiseTexture();
  const bun = mat(0xcc8840, { roughness: 0.86, bumpMap: noise, bumpScale: 0.16, side: THREE.DoubleSide });
  const patty = mat(0x4a2a18, { roughness: 0.85, bumpMap: noise, bumpScale: 0.24, side: THREE.DoubleSide });
  const cheese = mat(0xeea32a, { roughness: 0.38, metalness: 0.02 });
  const tomato = mat(0xbf3a28, { roughness: 0.42 });
  const tomatoLight = mat(0xd5503a, { roughness: 0.5 });
  const lettuce = mat(0x639a42, { roughness: 0.72, side: THREE.DoubleSide });
  const onion = mat(0xe6d7c8, { roughness: 0.55 });
  const seed = mat(0xf4dfb4, { roughness: 0.7 });

  add(group, roundedCylinder(4.95, 4.5, 1.3, 0.55), bun, [0, 0, 0]);

  add(group, roundedCylinder(4.8, 4.9, 1.7, 0.5), patty, [0, 1.28, 0]);
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * TAU;
    add(group, ellipsoid(0.55, 0.16, 0.4), mat(0x3f2416, { roughness: 0.95 }), [Math.cos(a) * 3.5, 2.98, Math.sin(a) * 3.5]);
  }

  add(group, roundedBox(9.1, 0.34, 9.1, 0.12), cheese, [0, 3.13, 0], [0, 0.32, 0]);
  add(group, roundedBox(2.6, 0.32, 1.6, 0.1), cheese, [3.8, 2.9, 2.3], [0.2, 0.5, -0.5]);
  add(group, roundedBox(2.1, 0.34, 1.3, 0.1), cheese, [-3.85, 2.84, -2.4], [-0.1, -0.4, 0.5]);
  add(group, roundedBox(2.3, 0.32, 1.4, 0.1), cheese, [0.2, 2.9, 3.95], [0.35, 0.1, 0.2]);

  add(group, new THREE.CylinderGeometry(2.55, 2.55, 0.55, 30), tomato, [-2.0, 3.58, 1.5], [0.05, 0, 0.04]);
  add(group, new THREE.CylinderGeometry(2.55, 2.55, 0.55, 30), tomatoLight, [2.1, 3.58, 1.1], [-0.04, 0, -0.03]);
  add(group, new THREE.TorusGeometry(2.25, 0.1, 8, 28), tomato, [-2.0, 3.87, 1.5], [Math.PI / 2, 0, 0]);
  add(group, new THREE.TorusGeometry(2.25, 0.1, 8, 28), mat(0xe96850, { roughness: 0.6 }), [2.1, 3.87, 1.1], [Math.PI / 2, 0, 0]);

  add(group, new THREE.TorusGeometry(1.65, 0.17, 10, 30), onion, [0.4, 4.1, -2.8], [Math.PI / 2, 0, 0]);

  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * TAU;
    const radius = 4.1 + Math.sin(i * 2.1) * 0.5;
    add(
      group,
      ellipsoid(1.9, 0.24, 0.95),
      lettuce,
      [Math.cos(a) * radius, 4.18 + (i % 3) * 0.09, Math.sin(a) * radius],
      [0, a + 0.3, 0.08],
    );
  }

  add(group, lathe(
    [
      [0, 0],
      [4.6, 0],
      [4.95, 0.16],
      [5.05, 0.7],
      [5.0, 1.35],
      [4.55, 2.1],
      [3.4, 2.55],
      [1.7, 2.72],
      [0, 2.76],
    ],
    56,
  ), bun, [0, 4.48, 0]);

  for (let i = 0; i < 34; i += 1) {
    const t = Math.sqrt(Math.random()) * 0.88;
    const a = Math.random() * TAU;
    const y = 4.48 + 2.7 * Math.pow(1 - t * t, 0.55);
    add(
      group,
      ellipsoid(0.2, 0.09, 0.12, 10, 8),
      seed,
      [Math.cos(a) * 5.02 * t, y + 0.03, Math.sin(a) * 5.02 * t],
      [Math.random() * 0.5, a, Math.random() * 0.3],
    );
  }

  return group;
}

function buildPizza(): THREE.Group {
  const group = new THREE.Group();
  const noise = getNoiseTexture();
  const dough = mat(0xd5a256, { roughness: 0.92, bumpMap: noise, bumpScale: 0.14, side: THREE.DoubleSide });
  const crust = mat(0xdda85c, { roughness: 0.86, bumpMap: noise, bumpScale: 0.16, side: THREE.DoubleSide });
  const char = mat(0x7d4d27, { roughness: 0.95 });
  const sauce = mat(0xa82d20, { roughness: 0.48, side: THREE.DoubleSide });
  const cheese = mat(0xf7e4ba, { roughness: 0.8, bumpMap: noise, bumpScale: 0.05 });
  const mozzarella = mat(0xfbf6e9, { roughness: 0.68 });
  const basil = mat(0x365e28, { roughness: 0.62, side: THREE.DoubleSide });

  add(group, new THREE.CylinderGeometry(15, 14.55, 0.55, 72), dough, [0, 0.3, 0]);
  add(group, new THREE.TorusGeometry(14.1, 0.82, 14, 72), crust, [0, 0.52, 0], [Math.PI / 2, 0, 0]);
  add(group, new THREE.CylinderGeometry(12.7, 12.7, 0.13, 72), sauce, [0, 0.62, 0]);

  for (let i = 0; i < 26; i += 1) {
    const a = (i / 26) * TAU;
    add(
      group,
      ellipsoid(0.75, 0.5, 0.65, 12, 8),
      crust,
      [Math.cos(a) * 14.2, 0.92, Math.sin(a) * 14.2],
      [0, a, 0],
    );
  }

  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * TAU + 0.22;
    add(
      group,
      ellipsoid(0.6 + Math.random() * 0.5, 0.18, 0.45 + Math.random() * 0.4, 10, 8),
      char,
      [Math.cos(a) * 14.15, 1.02, Math.sin(a) * 14.15],
      [0, a, 0],
    );
  }

  for (let i = 0; i < 28; i += 1) {
    const t = Math.sqrt(Math.random()) * 0.87;
    const a = Math.random() * TAU;
    add(
      group,
      ellipsoid(0.95 + Math.random() * 1.2, 0.12, 0.8 + Math.random() * 1.0, 16, 10),
      cheese,
      [Math.cos(a) * 12.3 * t, 0.79, Math.sin(a) * 12.3 * t],
      [0, Math.random() * TAU, 0],
    );
  }

  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * TAU + 0.8;
    const radius = 2.6 + Math.random() * 8.2;
    add(
      group,
      noisyEllipsoid(1.45 + Math.random() * 0.7, 0.24, 1.2 + Math.random() * 0.6, 0.12),
      mozzarella,
      [Math.cos(a) * radius, 0.88, Math.sin(a) * radius],
      [0, Math.random() * TAU, 0],
    );
  }

  for (let i = 0; i < 11; i += 1) {
    const a = (i / 11) * TAU + 0.35;
    const radius = 2.8 + Math.random() * 8.4;
    addLeaf(group, basil, [Math.cos(a) * radius, 0.98, Math.sin(a) * radius], Math.random() * TAU, 0.9 + Math.random() * 0.4);
  }

  return group;
}

function buildRamen(): THREE.Group {
  const group = new THREE.Group();
  const ceramic = mat(0xeee3d0, { roughness: 0.42, metalness: 0.02, side: THREE.DoubleSide });
  const band = mat(0xb9502f, { roughness: 0.45 });
  const broth = mat(0x97501f, { roughness: 0.24, metalness: 0.04, side: THREE.DoubleSide });
  const noodle = mat(0xe8be51, { roughness: 0.52 });
  const pork = mat(0x9a552b, { roughness: 0.55, side: THREE.DoubleSide });
  const eggWhite = mat(0xf4ecda, { roughness: 0.5 });
  const yolk = mat(0xee941f, { roughness: 0.4 });
  const scallion = mat(0x6c993c, { roughness: 0.58 });
  const nori = mat(0x1d2b22, { roughness: 0.75, side: THREE.DoubleSide });

  add(group, lathe(
    [
      [0, 0.45],
      [4.7, 0.42],
      [6.5, 1.55],
      [8.4, 4.6],
      [9.2, 6.5],
      [9.35, 6.92],
      [8.98, 7.05],
      [8.45, 6.92],
      [8.28, 6.55],
      [7.8, 5.35],
      [6.2, 3.2],
      [4.95, 2.02],
      [0, 1.82],
    ],
    64,
  ), ceramic, [0, 0, 0]);
  add(group, new THREE.TorusGeometry(9.0, 0.17, 10, 72), band, [0, 6.2, 0], [Math.PI / 2, 0, 0]);

  add(group, new THREE.CylinderGeometry(7.9, 7.9, 0.24, 56), broth, [0, 6.02, 0]);

  for (let ring = 0; ring < 4; ring += 1) {
    const points: THREE.Vector3[] = [];
    const turns = 2.4 + ring * 0.18;
    const phase = ring * 1.9;
    for (let i = 0; i <= 70; i += 1) {
      const t = i / 70;
      const angle = t * turns * TAU + phase;
      const radius = 0.8 + t * (6.1 - ring * 0.35);
      points.push(new THREE.Vector3(
        Math.cos(angle) * radius,
        6.26 + Math.sin(t * Math.PI * 4 + ring) * 0.16,
        Math.sin(angle) * radius,
      ));
    }
    add(group, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 90, 0.22, 6, false), noodle);
  }

  for (let i = 0; i < 2; i += 1) {
    const x = 2.9 - i * 1.2;
    const z = 1.2 + i * 1.2;
    add(group, roundedCylinder(3.05, 3.05, 0.55, 0.24), pork, [x, 6.35 + i * 0.06, z], [0.05, 0.3 + i, 0.04]);
    add(group, new THREE.TorusGeometry(2.35, 0.14, 8, 30, Math.PI * 1.15), mat(0xd4a273, { roughness: 0.62 }), [x, 6.72 + i * 0.06, z], [Math.PI / 2, 0.3 + i, 0.4]);
  }

  for (let i = 0; i < 2; i += 1) {
    const x = -3.1 + i * 4.1;
    const z = 1.6 - i * 0.7;
    add(group, ellipsoid(2.15, 1.2, 1.95), eggWhite, [x, 6.95, z], [0.03, i * 0.4, 0.02]);
    add(group, ellipsoid(1.18, 0.52, 1.04), yolk, [x + 0.08, 8.02, z - 0.04], [0.05, 0.2 + i * 0.4, 0]);
  }

  for (let i = 0; i < 18; i += 1) {
    const a = Math.random() * TAU;
    const radius = Math.random() * 6.8;
    add(
      group,
      new THREE.CylinderGeometry(0.46, 0.46, 0.32, 10),
      scallion,
      [Math.cos(a) * radius, 6.42, Math.sin(a) * radius],
      [Math.random() * 0.5, Math.random() * TAU, Math.random() * 0.5],
    );
  }

  add(group, roundedBox(4.8, 3.9, 0.12, 0.04, 2), nori, [3.6, 7.55, -4.5], [0.05, -0.55, 0.28]);

  return group;
}

function buildSushi(): THREE.Group {
  const group = new THREE.Group();
  const slate = mat(0x2c3033, { roughness: 0.48, metalness: 0.05, side: THREE.DoubleSide });
  const slateInner = mat(0x23272a, { roughness: 0.55, side: THREE.DoubleSide });
  const bronze = mat(0x8c6b3f, { roughness: 0.35, metalness: 0.55 });
  const rice = mat(0xf4efe1, { roughness: 0.86, bumpMap: getNoiseTexture(), bumpScale: 0.05 });
  const salmon = mat(0xffd9c0, { map: getSalmonTexture(), roughness: 0.5, metalness: 0 });
  const nori = mat(0x1b2721, { roughness: 0.7 });
  const filling = mat(0xe97c4a, { roughness: 0.45 });
  const avocado = mat(0x84a94f, { roughness: 0.6 });
  const ginger = mat(0xe3a99b, { roughness: 0.55 });
  const wasabi = mat(0x7fa64b, { roughness: 0.65 });

  add(group, roundedCylinder(11.2, 10.2, 0.75, 0.3, 64), slate, [0, 0, 0]);
  add(group, new THREE.CircleGeometry(9.9, 64), slateInner, [0, 0.76, 0], [-Math.PI / 2, 0, 0]);
  add(group, new THREE.TorusGeometry(10.35, 0.08, 8, 72), bronze, [0, 0.75, 0], [Math.PI / 2, 0, 0]);

  const nigiri = [
    { p: [-4.1, 0.78, 1.5] as Vec3, r: 0.18 },
    { p: [0.4, 0.78, -0.5] as Vec3, r: -0.22 },
    { p: [4.7, 0.78, 1.2] as Vec3, r: 0.32 },
  ];
  for (const item of nigiri) {
    add(group, ellipsoid(1.85, 1.02, 1.16), rice, [item.p[0], item.p[1] + 0.85, item.p[2]], [0, item.r, 0]);
    add(
      group,
      roundedBox(4.15, 0.6, 1.95, 0.2, 3),
      salmon,
      [item.p[0], item.p[1] + 1.97, item.p[2]],
      [0.04, item.r, 0],
    );
    for (let i = 0; i < 5; i += 1) {
      add(group, ellipsoid(0.07, 0.035, 0.05, 8, 6), mat(0xf7f1e4), [
        item.p[0] - 1.2 + Math.random() * 2.4,
        item.p[1] + 2.3,
        item.p[2] - 0.55 + Math.random() * 1.1,
      ]);
    }
  }

  const maki = [
    { p: [-4.4, 0.78, 5.2] as Vec3, r: 0.2 },
    { p: [-0.4, 0.78, 6.4] as Vec3, r: -0.5 },
    { p: [3.6, 0.78, 5.7] as Vec3, r: 0.7 },
  ];
  for (const item of maki) {
    add(group, new THREE.CylinderGeometry(1.75, 1.75, 2.35, 28), nori, [item.p[0], item.p[1] + 1.17, item.p[2]], [0, item.r, 0]);
    add(group, new THREE.CylinderGeometry(1.58, 1.58, 0.14, 28), rice, [item.p[0], item.p[1] + 2.38, item.p[2]], [0, item.r, 0]);
    add(group, ellipsoid(0.5, 0.22, 0.5), filling, [item.p[0], item.p[1] + 2.48, item.p[2]], [0, item.r, 0]);
    add(group, ellipsoid(0.28, 0.16, 0.28), avocado, [item.p[0] + 0.48, item.p[1] + 2.48, item.p[2] - 0.15], [0, item.r, 0]);
  }

  add(group, ellipsoid(1.2, 0.85, 1.0), wasabi, [-6.7, 0.93, 2.9]);
  for (let i = 0; i < 4; i += 1) {
    add(group, ellipsoid(0.95, 0.16, 0.62), ginger, [-6.5 + i * 0.42, 0.95 + i * 0.07, 4.3 - i * 0.22], [0, 0.4 * i, 0.2]);
  }

  const soyBowl = mat(0xe9dfcd, { roughness: 0.45, side: THREE.DoubleSide });
  add(group, roundedCylinder(2.35, 1.75, 1.15, 0.2, 32), soyBowl, [7.2, 0.78, -5.4]);
  add(group, new THREE.CircleGeometry(1.95, 32), mat(0x241309, { roughness: 0.22 }), [7.2, 1.92, -5.4], [-Math.PI / 2, 0, 0]);
  add(group, new THREE.TorusGeometry(2.05, 0.08, 8, 32), bronze, [7.2, 1.94, -5.4], [Math.PI / 2, 0, 0]);

  return group;
}

function buildPasta(): THREE.Group {
  const group = new THREE.Group();
  const porcelain = mat(0xefe8dc, { roughness: 0.42, metalness: 0.02, side: THREE.DoubleSide });
  const pasta = mat(0xd9a93f, { roughness: 0.55 });
  const pesto = mat(0x476f2b, { roughness: 0.58 });
  const pestoLight = mat(0x5f8a37, { roughness: 0.6 });
  const tomato = mat(0xc63f2b, { roughness: 0.42 });
  const basil = mat(0x38612a, { roughness: 0.62, side: THREE.DoubleSide });
  const parmesan = mat(0xf4e7ba, { roughness: 0.55 });
  const pineNut = mat(0xe3ce9d, { roughness: 0.62 });

  add(group, roundedCylinder(12.8, 11.9, 0.65, 0.3, 64), porcelain, [0, 0, 0]);
  add(group, new THREE.CircleGeometry(10.4, 64), porcelain, [0, 0.66, 0], [-Math.PI / 2, 0, 0]);

  for (let nest = 0; nest < 6; nest += 1) {
    const points: THREE.Vector3[] = [];
    const phase = nest * 1.15;
    const turnCount = 2.15;
    for (let i = 0; i <= 64; i += 1) {
      const t = i / 64;
      const angle = t * turnCount * TAU + phase;
      const radius = 1.1 + t * (7.3 - nest * 0.5);
      points.push(new THREE.Vector3(
        Math.cos(angle) * radius,
        1.05 + Math.sin(t * Math.PI * 3 + nest) * 0.22,
        Math.sin(angle) * radius * 0.82,
      ));
    }
    add(
      group,
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 110, 0.38, 6, false),
      pasta,
      [0, 0, 0],
      [0, 0, 0],
      [1, 0.58, 1],
    );
  }

  for (let i = 0; i < 26; i += 1) {
    const a = Math.random() * TAU;
    const radius = Math.sqrt(Math.random()) * 7.8;
    add(
      group,
      ellipsoid(0.75 + Math.random() * 0.95, 0.2, 0.6 + Math.random() * 0.7),
      Math.random() > 0.5 ? pesto : pestoLight,
      [Math.cos(a) * radius, 1.32 + Math.random() * 0.28, Math.sin(a) * radius * 0.85],
      [0, Math.random() * TAU, 0],
    );
  }

  for (let i = 0; i < 14; i += 1) {
    const a = Math.random() * TAU;
    const radius = Math.random() * 7;
    add(
      group,
      ellipsoid(0.33, 0.24, 0.26),
      pineNut,
      [Math.cos(a) * radius, 1.62, Math.sin(a) * radius * 0.85],
      [Math.random() * 0.6, Math.random() * TAU, 0],
    );
  }

  for (let i = 0; i < 3; i += 1) {
    const a = 1.2 + i * 2.05;
    const x = Math.cos(a) * 5.3;
    const z = Math.sin(a) * 5.3 * 0.8;
    add(group, ellipsoid(1.6, 0.85, 1.6), tomato, [x, 1.62, z], [0, 0, 0.1]);
  }

  for (let i = 0; i < 8; i += 1) {
    const a = Math.random() * TAU;
    const radius = 1.6 + Math.random() * 6.2;
    addLeaf(group, basil, [Math.cos(a) * radius, 1.55, Math.sin(a) * radius * 0.9], Math.random() * TAU, 0.7 + Math.random() * 0.3);
  }

  for (let i = 0; i < 9; i += 1) {
    const a = Math.random() * TAU;
    const radius = 2 + Math.random() * 5.8;
    add(
      group,
      roundedBox(2.1, 0.07, 0.9, 0.03, 2),
      parmesan,
      [Math.cos(a) * radius, 1.78, Math.sin(a) * radius * 0.9],
      [0, Math.random() * TAU, 0.08],
    );
  }

  return group;
}

function buildBrownie(): THREE.Group {
  const group = new THREE.Group();
  const plate = mat(0x2b2e30, { roughness: 0.45, metalness: 0.04, side: THREE.DoubleSide });
  const plateInner = mat(0x222527, { roughness: 0.5, side: THREE.DoubleSide });
  const brownie = mat(0x452718, { roughness: 0.9, bumpMap: getNoiseTexture(), bumpScale: 0.26 });
  const ganache = mat(0x281209, { roughness: 0.26, metalness: 0.03 });
  const iceCream = mat(0xf4e5c4, { roughness: 0.7, bumpMap: getNoiseTexture(), bumpScale: 0.15 });
  const sauce = mat(0x2a120a, { roughness: 0.2, metalness: 0.05 });
  const mint = mat(0x4a7a38, { roughness: 0.58, side: THREE.DoubleSide });

  add(group, roundedCylinder(9.2, 8.5, 0.62, 0.28, 56), plate, [0, 0, 0]);
  add(group, new THREE.CircleGeometry(7.3, 56), plateInner, [0, 0.63, 0], [-Math.PI / 2, 0, 0]);

  add(group, roundedBox(7.7, 3.4, 7.7, 0.3, 4), brownie, [0, 2.25, 0], [0, 0.18, 0]);
  add(group, roundedBox(7.55, 0.35, 7.55, 0.22, 3), ganache, [0, 4.1, 0], [0, 0.18, 0]);

  for (let i = 0; i < 22; i += 1) {
    const a = Math.random() * TAU;
    const radius = Math.random() * 3.6;
    add(
      group,
      ellipsoid(0.09, 0.08, 0.09, 8, 6),
      mat(0xf4e9d2),
      [Math.cos(a) * radius, 4.32, Math.sin(a) * radius],
    );
  }

  add(group, noisyEllipsoid(2.8, 2.65, 2.8, 0.07), iceCream, [2.3, 5.55, -1.6], [0.08, 0.4, 0.04]);
  add(group, noisyEllipsoid(1.35, 1.2, 1.3, 0.09), iceCream, [1.2, 8.0, -1.0], [0.1, -0.3, 0.1]);
  add(group, ellipsoid(2.0, 0.08, 1.45), sauce, [2.2, 4.32, 2.35], [0, 0.4, 0]);

  const drizzle = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.5, 8.05, -1.4),
    new THREE.Vector3(3.0, 7.35, -0.6),
    new THREE.Vector3(4.05, 6.2, 0.4),
    new THREE.Vector3(3.95, 5.05, 1.5),
    new THREE.Vector3(3.1, 4.45, 2.45),
  ]);
  add(group, new THREE.TubeGeometry(drizzle, 48, 0.22, 6, false), sauce);

  addLeaf(group, mint, [1.15, 8.8, -0.85], 0.7, 0.9);
  addLeaf(group, mint, [2.2, 8.6, -2.1], -0.5, 0.7);
  addLeaf(group, mint, [-2.3, 0.72, 2.4], 1.2, 0.8);

  return group;
}

function buildLemonade(): THREE.Group {
  const group = new THREE.Group();
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xdfe9e4,
    transparent: true,
    opacity: 0.3,
    roughness: 0.06,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const liquid = mat(0xe0a81e, { roughness: 0.14, metalness: 0.02, transparent: true, opacity: 0.84, side: THREE.DoubleSide });
  const ice = new THREE.MeshPhysicalMaterial({
    color: 0xeaf7ff,
    transparent: true,
    opacity: 0.58,
    roughness: 0.08,
    metalness: 0,
    depthWrite: false,
  });
  const lemon = mat(0xf0c62e, { roughness: 0.48 });
  const pith = mat(0xf7f0d6, { roughness: 0.58 });
  const coral = mat(0xd35f45, { roughness: 0.5 });
  const mint = mat(0x477636, { roughness: 0.58, side: THREE.DoubleSide });

  add(group, lathe(
    [
      [0, 0.2],
      [3.85, 0.2],
      [4.2, 0.7],
      [4.35, 4.2],
      [4.35, 15.4],
      [4.2, 15.9],
      [4.05, 15.85],
      [4.05, 15.2],
      [4.02, 4.4],
      [3.85, 1.1],
      [3.55, 0.9],
      [0, 0.92],
    ],
    56,
  ), glass, [0, 0, 0]);

  add(group, new THREE.CylinderGeometry(3.68, 3.5, 11.4, 44), liquid, [0, 6.55, 0]);
  add(group, new THREE.CircleGeometry(3.68, 44), liquid, [0, 12.25, 0], [-Math.PI / 2, 0, 0]);

  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * TAU + 0.5;
    add(
      group,
      roundedBox(1.95, 1.95, 1.95, 0.25, 3),
      ice,
      [Math.cos(a) * 1.55, 4.2 + i * 1.35, Math.sin(a) * 1.55],
      [Math.random() * TAU, Math.random() * TAU, Math.random() * TAU],
    );
  }

  for (let i = 0; i < 12; i += 1) {
    add(group, new THREE.SphereGeometry(0.1 + Math.random() * 0.12, 8, 6), ice, [
      (Math.random() - 0.5) * 5.6,
      2.4 + Math.random() * 9.6,
      (Math.random() - 0.5) * 5.6,
    ]);
  }

  add(group, new THREE.TorusGeometry(4.25, 0.09, 8, 56), glass, [0, 15.35, 0], [Math.PI / 2, 0, 0]);

  const wheel = new THREE.Group();
  add(wheel, new THREE.CylinderGeometry(3.2, 3.2, 0.3, 40), lemon, [0, 0, 0]);
  add(wheel, new THREE.TorusGeometry(3.0, 0.1, 8, 44), pith, [0, 0.16, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * TAU + 0.15;
    add(
      wheel,
      new THREE.BoxGeometry(2.8, 0.05, 0.08),
      pith,
      [Math.cos(a) * 1.46, 0.17, Math.sin(a) * 1.46],
      [0, -a, 0],
    );
  }
  add(wheel, new THREE.CylinderGeometry(0.28, 0.28, 0.32, 16), pith, [0, 0.06, 0]);
  wheel.position.set(0, 12.52, 0.2);
  wheel.rotation.set(-0.42, 0.18, 0.12);
  group.add(wheel);

  add(group, new THREE.CylinderGeometry(0.32, 0.32, 23, 14), coral, [1.0, 11.6, -0.7], [0.03, 0, 0.1]);

  addLeaf(group, mint, [1.55, 13.3, 1.05], 0.6, 0.85);
  addLeaf(group, mint, [0.45, 13.4, 1.6], 1.4, 0.7);
  addLeaf(group, mint, [2.5, 13.15, 0.45], -0.3, 0.65);

  return group;
}

function buildBruschetta(): THREE.Group {
  const group = new THREE.Group();
  const wood = mat(0xffffff, { map: getWoodTexture(), roughness: 0.72 });
  const bread = mat(0xcb914a, { roughness: 0.86, bumpMap: getNoiseTexture(), bumpScale: 0.18 });
  const crust = mat(0x8b5627, { roughness: 0.9 });
  const tomato = mat(0xc93925, { roughness: 0.42 });
  const tomatoLight = mat(0xd94e35, { roughness: 0.48 });
  const mozzarella = mat(0xf6efdf, { roughness: 0.55 });
  const basil = mat(0x38612a, { roughness: 0.62, side: THREE.DoubleSide });

  add(group, roundedBox(24.5, 1.5, 14.5, 0.5, 4), wood, [0, 0.75, 0]);
  add(group, roundedBox(22.5, 0.06, 12.6, 0.03, 2), mat(0x6c4023, { roughness: 0.75 }), [0, 1.51, 0]);

  const slices = [
    { x: -5.4, rot: -0.16 },
    { x: 5.2, rot: 0.14 },
  ];
  for (const slice of slices) {
    add(group, roundedBox(9.4, 1.7, 6.6, 0.35, 4), bread, [slice.x, 2.36, 0], [0, slice.rot, 0]);
    add(group, roundedBox(9.6, 0.5, 6.8, 0.22, 3), crust, [slice.x, 1.8, 0], [0, slice.rot, 0]);
    for (let i = 0; i < 3; i += 1) {
      add(
        group,
        roundedBox(0.2, 0.05, 5.4, 0.02, 1),
        mat(0x603818, { roughness: 0.85 }),
        [slice.x - 2.2 + i * 2.2, 3.24, 0],
        [0, slice.rot + 0.1, 0],
      );
    }
    for (let i = 0; i < 13; i += 1) {
      const a = Math.random() * TAU;
      const radius = Math.sqrt(Math.random()) * 2.65;
      const x = slice.x + Math.cos(a) * radius;
      const z = Math.sin(a) * radius * 0.85;
      add(
        group,
        roundedBox(1.0, 0.9, 1.0, 0.12, 2),
        Math.random() > 0.5 ? tomato : tomatoLight,
        [x, 3.56, z],
        [0, Math.random() * TAU, 0],
      );
    }
    add(group, ellipsoid(1.5, 0.8, 1.3), mozzarella, [slice.x + 0.8, 3.62, 0.4]);
    add(group, ellipsoid(1.15, 0.68, 1.05), mozzarella, [slice.x - 1.0, 3.6, -0.8]);
    addLeaf(group, basil, [slice.x, 3.78, 0.2], slice.rot + 0.5, 0.95);
    addLeaf(group, basil, [slice.x + 1.5, 3.74, -0.8], slice.rot - 0.4, 0.8);
    addLeaf(group, basil, [slice.x - 1.6, 3.72, 0.9], slice.rot + 1.4, 0.7);
  }

  return group;
}

const builders: Record<DishId, () => THREE.Group> = {
  bruschetta: buildBruschetta,
  burger: buildBurger,
  pizza: buildPizza,
  ramen: buildRamen,
  sushi: buildSushi,
  pasta: buildPasta,
  brownie: buildBrownie,
  lemonade: buildLemonade,
};

export interface DishModel {
  group: THREE.Group;
  bounds: THREE.Box3;
}

export function buildDishModel(id: DishId): DishModel {
  const group = builders[id]();
  group.updateMatrixWorld(true);

  let bounds = new THREE.Box3().setFromObject(group);
  const center = bounds.getCenter(new THREE.Vector3());
  group.position.x -= center.x;
  group.position.z -= center.z;
  group.position.y -= bounds.min.y;
  group.updateMatrixWorld(true);

  bounds = new THREE.Box3().setFromObject(group);
  group.traverse((object) => {
    if (object instanceof THREE.Mesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });

  return { group, bounds };
}

export function addContactShadow(group: THREE.Group, bounds: THREE.Box3): void {
  const size = bounds.getSize(new THREE.Vector3());
  const width = Math.max(size.x, size.z) * 1.55;
  const geometry = new THREE.PlaneGeometry(width, width);
  const material = new THREE.MeshBasicMaterial({
    map: getShadowTexture(),
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
  });
  const plane = new THREE.Mesh(geometry, material);
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = 0.06;
  plane.renderOrder = 2;
  group.add(plane);
}

export function disposeModel(root: THREE.Object3D): void {
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    object.geometry.dispose();
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) {
      material.dispose();
    }
  });
}

export function dishRotationY(id: DishId): number {
  switch (id) {
    case 'burger':
      return 0.35;
    case 'ramen':
      return -0.2;
    case 'sushi':
      return 0.15;
    case 'brownie':
      return 0.4;
    case 'lemonade':
      return -0.1;
    default:
      return 0;
  }
}
