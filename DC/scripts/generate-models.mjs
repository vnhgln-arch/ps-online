import * as THREE from "three";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const outputDir = path.resolve("public/models");
await mkdir(outputDir, { recursive: true });

const exporter = new GLTFExporter();

function material(color) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.82
  });
}

function addBox(parent, size, color, position) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(...size),
    material(color)
  );

  mesh.position.set(...position);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addSphere(parent, radius, color, position, segments = 12) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(radius, segments, Math.max(8, segments >> 1)),
    material(color)
  );

  mesh.position.set(...position);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function addCone(parent, radius, height, color, position, rotation = [0, 0, 0]) {
  const mesh = new THREE.Mesh(
    new THREE.ConeGeometry(radius, height, 8),
    material(color)
  );

  mesh.position.set(...position);
  mesh.rotation.set(...rotation);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function addCylinder(parent, radiusTop, radiusBottom, height, color, position) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusTop, radiusBottom, height, 8),
    material(color)
  );

  mesh.position.set(...position);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function makePlayer() {
  const root = new THREE.Group();
  root.name = "Player";

  addBox(root, [0.8, 1.1, 0.45], 0x355bba, [0, 1.55, 0]);
  addSphere(root, 0.34, 0xe9b795, [0, 2.38, 0]);

  // Tay
  addBox(root, [0.22, 0.8, 0.24], 0x355bba, [-0.56, 1.5, 0]);
  addBox(root, [0.22, 0.8, 0.24], 0x355bba, [0.56, 1.5, 0]);

  // Chân
  addBox(root, [0.3, 0.8, 0.32], 0x26385f, [-0.22, 0.48, 0]);
  addBox(root, [0.3, 0.8, 0.32], 0x26385f, [0.22, 0.48, 0]);

  // Kiếm và chuôi
  addBox(root, [0.1, 1.2, 0.12], 0xd9e1f2, [0.82, 1.55, 0]);
  addBox(root, [0.43, 0.1, 0.16], 0xe1b84f, [0.82, 1.05, 0]);

  // Khiên
  const shield = new THREE.Mesh(
    new THREE.CylinderGeometry(0.4, 0.4, 0.15, 8),
    material(0x597fb8)
  );

  shield.position.set(-0.78, 1.5, 0.1);
  shield.rotation.x = Math.PI / 2;
  root.add(shield);

  // Mắt
  addSphere(root, 0.045, 0x20202a, [-0.13, 2.4, 0.29]);
  addSphere(root, 0.045, 0x20202a, [0.13, 2.4, 0.29]);

  return root;
}

function makeMonster(type) {
  const palettes = {
    forest: [0x667242, 0x8c6947, 0xd2c89e],
    desert: [0xc27a38, 0x8e4f2c, 0xead074],
    ice: [0x8dc7dc, 0xd3edf0, 0xe9fbff],
    volcano: [0x583942, 0x8b3b30, 0xff9b36],
    ruins: [0x77766f, 0xaaa18b, 0xcfc6ab]
  };

  const [bodyColor, headColor, hornColor] =
    palettes[type] ?? palettes.forest;

  const root = new THREE.Group();
  root.name = `Monster_${type}`;

  addSphere(root, 0.78, bodyColor, [0, 1.2, 0]);
  addSphere(root, 0.53, headColor, [0, 2.13, 0.06]);
  addSphere(root, 0.27, headColor, [0, 1.96, 0.47]);

  // Tay và chân
  addBox(root, [0.32, 1, 0.35], bodyColor, [-0.78, 1.25, 0]);
  addBox(root, [0.32, 1, 0.35], bodyColor, [0.78, 1.25, 0]);
  addBox(root, [0.4, 0.75, 0.45], bodyColor, [-0.36, 0.42, 0]);
  addBox(root, [0.4, 0.75, 0.45], bodyColor, [0.36, 0.42, 0]);

  // Sừng
  addCone(root, 0.18, 0.72, hornColor, [-0.33, 2.85, 0], [0, 0, 0.35]);
  addCone(root, 0.18, 0.72, hornColor, [0.33, 2.85, 0], [0, 0, -0.35]);

  // Mắt
  const eyeColor = type === "ice" ? 0x50dfff : 0xff492c;
  addSphere(root, 0.08, eyeColor, [-0.2, 2.2, 0.51]);
  addSphere(root, 0.08, eyeColor, [0.2, 2.2, 0.51]);

  // Chùy
  addCylinder(root, 0.07, 0.1, 1, 0x75442e, [0.95, 1.25, 0]);
  addSphere(root, 0.24, hornColor, [0.95, 1.85, 0]);

  return root;
}

function addTree(parent, x, z, leafColor, scale = 1) {
  const tree = new THREE.Group();
  tree.position.set(x, 0, z);
  tree.scale.setScalar(scale);

  addCylinder(tree, 0.18, 0.28, 1.4, 0x68452e, [0, 0.7, 0]);
  addCone(tree, 1.05, 2.3, leafColor, [0, 2.25, 0]);
  addCone(tree, 0.8, 1.8, leafColor, [0, 3, 0]);

  parent.add(tree);
}

function makeMap() {
  const root = new THREE.Group();
  root.name = "ForestMap";

  // Mặt đất
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80),
    material(0x587b45)
  );

  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.05;
  floor.receiveShadow = true;
  root.add(floor);

  // Đường đá
  for (let z = -22; z <= 22; z += 2) {
    addBox(root, [1.8, 0.12, 1.65], 0x827b70, [0, 0.03, z]);
  }

  // Cây hai bên đường
  for (let i = 0; i < 24; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (4.5 + (i % 4));
    const z = -22 + i * 1.9;

    addTree(root, x, z, 0x286143, 0.9 + (i % 3) * 0.12);
  }

  // Cổng đá
  addBox(root, [0.75, 3.4, 0.8], 0x777064, [-3.3, 1.7, -12]);
  addBox(root, [0.75, 3.4, 0.8], 0x777064, [3.3, 1.7, -12]);
  addBox(root, [7.4, 0.55, 1], 0x918879, [0, 3.4, -12]);

  return root;
}

function exportGLB(filename, object) {
  return new Promise((resolve, reject) => {
    exporter.parse(
      object,
      async result => {
        if (!(result instanceof ArrayBuffer)) {
          reject(new Error(`Không xuất được file GLB: ${filename}`));
          return;
        }

        try {
          await writeFile(
            path.join(outputDir, filename),
            Buffer.from(result)
          );
          console.log(`Đã tạo public/models/${filename}`);
          resolve();
        } catch (error) {
          reject(error);
        }
      },
      error => reject(error),
      { binary: true }
    );
  });
}

const models = [
  ["player.glb", makePlayer()],
  ["monster-forest.glb", makeMonster("forest")],
  ["monster-desert.glb", makeMonster("desert")],
  ["monster-ice.glb", makeMonster("ice")],
  ["monster-volcano.glb", makeMonster("volcano")],
  ["monster-ruins.glb", makeMonster("ruins")],
  ["forest-map.glb", makeMap()]
];

for (const [filename, model] of models) {
  await exportGLB(filename, model);
}

console.log("Hoàn tất tạo các model GLB.");