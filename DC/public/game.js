import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js";

const container = document.querySelector("#game");
const status = document.querySelector("#status");
const errorBox = document.querySelector("#error");

if (!container) {
  throw new Error('Không tìm thấy phần tử #game trong public/index.html');
}

// Scene, camera, renderer
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9ba9b0);
scene.fog = new THREE.Fog(0x9ba9b0, 24, 75);

const camera = new THREE.PerspectiveCamera(
  48,
  window.innerWidth / window.innerHeight,
  0.1,
  200
);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
container.appendChild(renderer.domElement);

// Ánh sáng
scene.add(new THREE.HemisphereLight(0xe6f0ff, 0x38342d, 2));

const keyLight = new THREE.DirectionalLight(0xffe1b5, 3.2);
keyLight.position.set(-7, 12, 7);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(0x8fb5d5, 1.2);
fillLight.position.set(7, 5, -5);
scene.add(fillLight);

// Vật liệu, hình khối
function material(color, roughness = 0.8, metalness = 0) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness
  });
}

function addMesh(parent, geometry, mat, position, rotation = [0, 0, 0]) {
  const mesh = new THREE.Mesh(geometry, mat);
  mesh.position.set(...position);
  mesh.rotation.set(...rotation);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function box(parent, size, mat, position, rotation = [0, 0, 0]) {
  return addMesh(
    parent,
    new THREE.BoxGeometry(...size),
    mat,
    position,
    rotation
  );
}

function sphere(parent, size, mat, position, segments = 20) {
  const mesh = addMesh(
    parent,
    new THREE.SphereGeometry(1, segments, 16),
    mat,
    position
  );
  mesh.scale.set(...size);
  return mesh;
}

function cylinder(parent, top, bottom, height, mat, position, segments = 12) {
  return addMesh(
    parent,
    new THREE.CylinderGeometry(top, bottom, height, segments),
    mat,
    position
  );
}

function capsule(parent, radius, length, mat, position, rotation = [0, 0, 0]) {
  return addMesh(
    parent,
    new THREE.CapsuleGeometry(radius, length, 5, 10),
    mat,
    position,
    rotation
  );
}

// Mặt đất
const groundMat = material(0x59614c);
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(120, 120),
  groundMat
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.06;
ground.receiveShadow = true;
scene.add(ground);

// Đường đất
const path = new THREE.Mesh(
  new THREE.PlaneGeometry(5, 100),
  material(0x776b57)
);
path.rotation.x = -Math.PI / 2;
path.position.set(0, -0.035, -7);
path.receiveShadow = true;
scene.add(path);

// Đá rải trên đường
const stoneMat = material(0x999183);
for (let i = 0; i < 32; i++) {
  const stone = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.2 + Math.random() * 0.12, 0),
    stoneMat
  );
  stone.position.set(
    (Math.random() - 0.5) * 3.6,
    0.04,
    12 - i * 1.25
  );
  stone.rotation.set(Math.random(), Math.random(), Math.random());
  stone.castShadow = true;
  scene.add(stone);
}

// Cây phong cách fantasy trưởng thành
function createTree(x, z, scale = 1) {
  const tree = new THREE.Group();
  tree.position.set(x, 0, z);
  tree.scale.setScalar(scale);

  const bark = material(0x493b31);
  const leaves = material(0x344d3c);

  cylinder(tree, 0.22, 0.34, 2.7, bark, [0, 1.35, 0], 9);

  const crown1 = addMesh(
    tree,
    new THREE.ConeGeometry(1.45, 3.2, 8),
    leaves,
    [0, 3.2, 0]
  );
  crown1.rotation.y = 0.2;

  const crown2 = addMesh(
    tree,
    new THREE.ConeGeometry(1.08, 2.6, 8),
    material(0x415b43),
    [0, 4.25, 0]
  );
  crown2.rotation.y = 0.5;

  scene.add(tree);
}

for (let i = 0; i < 28; i++) {
  const side = i % 2 === 0 ? -1 : 1;
  createTree(
    side * (5 + Math.random() * 7),
    15 - i * 1.8,
    0.8 + Math.random() * 0.65
  );
}

// Đá lớn hai bên khung cảnh
const rockMat = material(0x555650);
for (let i = 0; i < 14; i++) {
  const side = i % 2 ? 1 : -1;
  const rock = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.8 + Math.random() * 0.9, 1),
    rockMat
  );

  rock.position.set(side * (7 + Math.random() * 5), 0.3, 8 - i * 2.8);
  rock.scale.y = 0.65 + Math.random() * 0.5;
  rock.rotation.set(Math.random(), Math.random(), Math.random());
  rock.castShadow = true;
  rock.receiveShadow = true;
  scene.add(rock);
}

// Tạo hiệp sĩ
function createKnight() {
  const root = new THREE.Group();
  root.name = "Knight";

  const armor = material(0x59636a, 0.34, 0.72);
  const darkArmor = material(0x303940, 0.4, 0.6);
  const leather = material(0x47352b, 0.82);
  const skin = material(0xb98667, 0.9);
  const cloth = material(0x6a2928, 0.86);
  const gold = material(0xa98143, 0.35, 0.72);

  // Hông và áo giáp
  box(root, [0.58, 0.35, 0.38], darkArmor, [0, 1.25, 0]);
  box(root, [0.86, 0.92, 0.48], armor, [0, 1.91, 0]);

  // Áo vải phía sau
  const cape = box(root, [0.76, 1.35, 0.12], cloth, [0, 1.72, -0.34]);
  cape.rotation.x = -0.09;

  // Viền áo giáp trước ngực
  box(root, [0.09, 0.78, 0.045], gold, [0, 1.9, 0.253]);
  box(root, [0.62, 0.075, 0.05], gold, [0, 2.17, 0.25]);

  // Cổ
  cylinder(root, 0.16, 0.18, 0.22, darkArmor, [0, 2.42, 0]);

  // Đầu và tóc
  sphere(root, [0.27, 0.34, 0.26], skin, [0, 2.77, 0]);
  sphere(root, [0.29, 0.14, 0.27], darkArmor, [0, 3.02, -0.01]);

  // Mũ giáp và sống mũi
  sphere(root, [0.31, 0.3, 0.29], armor, [0, 2.91, 0.02]);
  box(root, [0.34, 0.08, 0.28], darkArmor, [0, 2.77, 0.11]);
  box(root, [0.07, 0.24, 0.08], gold, [0, 2.78, 0.26]);

  // Vai
  sphere(root, [0.3, 0.25, 0.28], darkArmor, [-0.57, 2.28, 0]);
  sphere(root, [0.3, 0.25, 0.28], darkArmor, [0.57, 2.28, 0]);

  // Tay
  capsule(root, 0.12, 0.52, armor, [-0.65, 1.82, 0], [0, 0, -0.18]);
  capsule(root, 0.12, 0.52, armor, [0.65, 1.82, 0], [0, 0, 0.18]);
  sphere(root, [0.14, 0.13, 0.14], leather, [-0.72, 1.48, 0.03]);
  sphere(root, [0.14, 0.13, 0.14], leather, [0.72, 1.48, 0.03]);

  // Đai
  box(root, [0.65, 0.13, 0.43], leather, [0, 1.38, 0]);
  box(root, [0.16, 0.17, 0.08], gold, [0, 1.38, 0.24]);

  // Chân
  capsule(root, 0.16, 0.52, darkArmor, [-0.2, 0.79, 0], [0, 0, 0.03]);
  capsule(root, 0.16, 0.52, darkArmor, [0.2, 0.79, 0], [0, 0, -0.03]);
  box(root, [0.31, 0.18, 0.48], leather, [-0.2, 0.35, 0.08]);
  box(root, [0.31, 0.18, 0.48], leather, [0.2, 0.35, 0.08]);

  // Kiếm tay phải
  const sword = new THREE.Group();
  sword.position.set(0.82, 1.36, 0.08);
  sword.rotation.z = -0.18;

  box(sword, [0.1, 0.92, 0.045], material(0xc7d0d1, 0.23, 0.85), [0, 0.55, 0]);
  box(sword, [0.42, 0.09, 0.09], gold, [0, 0.12, 0]);
  cylinder(sword, 0.055, 0.055, 0.34, leather, [0, -0.08, 0], 8);
  sphere(sword, [0.09, 0.09, 0.09], gold, [0, -0.27, 0]);

  root.add(sword);
  root.userData.sword = sword;

  // Khiên tay trái
  const shield = new THREE.Group();
  shield.position.set(-0.88, 1.77, 0.13);
  shield.rotation.y = -0.12;

  const shieldBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.43, 0.36, 0.16, 8),
    darkArmor
  );
  shieldBody.rotation.x = Math.PI / 2;
  shield.add(shieldBody);

  const shieldMark = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.25, 0.18, 8),
    cloth
  );
  shieldMark.rotation.x = Math.PI / 2;
  shieldMark.position.z = 0.01;
  shield.add(shieldMark);

  const shieldBoss = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 12, 8),
    gold
  );
  shieldBoss.position.z = 0.12;
  shield.add(shieldBoss);
  root.add(shield);

  scene.add(root);
  return root;
}

// Tạo quái dạng chiến binh
function createEnemy() {
  const root = new THREE.Group();
  root.name = "Enemy";

  const body = material(0x4d403b, 0.78);
  const armor = material(0x44383e, 0.42, 0.48);
  const bone = material(0x9b8870, 0.8);
  const eye = new THREE.MeshStandardMaterial({
    color: 0xe64325,
    emissive: 0x801400,
    emissiveIntensity: 1.4
  });

  // Thân
  sphere(root, [0.67, 0.72, 0.43], body, [0, 1.63, 0]);
  box(root, [0.72, 0.18, 0.48], armor, [0, 1.18, 0]);

  // Đầu
  sphere(root, [0.43, 0.46, 0.37], body, [0, 2.47, 0.04]);
  addMesh(root, new THREE.ConeGeometry(0.16, 0.65, 7), bone, [-0.3, 2.92, 0], [0, 0, 0.48]);
  addMesh(root, new THREE.ConeGeometry(0.16, 0.65, 7), bone, [0.3, 2.92, 0], [0, 0, -0.48]);

  sphere(root, [0.09, 0.07, 0.045], eye, [-0.17, 2.5, 0.36]);
  sphere(root, [0.09, 0.07, 0.045], eye, [0.17, 2.5, 0.36]);

  // Tay, chân
  capsule(root, 0.18, 0.62, body, [-0.72, 1.66, 0], [0, 0, -0.3]);
  capsule(root, 0.18, 0.62, body, [0.72, 1.66, 0], [0, 0, 0.3]);
  capsule(root, 0.19, 0.46, armor, [-0.23, 0.69, 0], [0, 0, 0.04]);
  capsule(root, 0.19, 0.46, armor, [0.23, 0.69, 0], [0, 0, -0.04]);

  // Chùy
  const club = new THREE.Group();
  club.position.set(0.98, 1.18, 0.1);
  club.rotation.z = -0.35;
  cylinder(club, 0.07, 0.1, 1.2, leather, [0, 0.36, 0]);
  sphere(club, [0.27, 0.32, 0.27], bone, [0, 1.02, 0]);
  root.add(club);

  scene.add(root);
  return root;
}

const player = createKnight();
player.position.set(0, 0, 4);

const enemy = createEnemy();
enemy.position.set(2.7, 0, -4);
enemy.rotation.y = -0.3;

// Camera
camera.position.set(0, 6.2, 12);
camera.lookAt(0, 1.3, 0);

status.textContent = "Game đã tải — dùng WASD hoặc phím mũi tên để di chuyển.";

// Điều khiển
const keys = new Set();
let attackTime = 0;

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  keys.add(key);

  if (key === " " && attackTime <= 0) {
    attackTime = 0.35;
  }
});

window.addEventListener("keyup", (event) => {
  keys.delete(event.key.toLowerCase());
});

window.addEventListener("blur", () => keys.clear());

// Animation
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);
  const moveSpeed = 3.2 * delta;

  if (keys.has("w") || keys.has("arrowup")) player.position.z -= moveSpeed;
  if (keys.has("s") || keys.has("arrowdown")) player.position.z += moveSpeed;
  if (keys.has("a") || keys.has("arrowleft")) player.position.x -= moveSpeed;
  if (keys.has("d") || keys.has("arrowright")) player.position.x += moveSpeed;

  player.position.x = THREE.MathUtils.clamp(player.position.x, -10, 10);
  player.position.z = THREE.MathUtils.clamp(player.position.z, -12, 16);

  // Nhân vật luôn hướng về quái
  player.rotation.y = Math.atan2(
    enemy.position.x - player.position.x,
    enemy.position.z - player.position.z
  );

  // Vung kiếm khi nhấn Space
  if (attackTime > 0) {
    attackTime -= delta;
    player.userData.sword.rotation.x = Math.sin(attackTime * 18) * 0.75;
    player.userData.sword.rotation.z = -0.18 - Math.sin(attackTime * 18) * 0.6;
  } else {
    player.userData.sword.rotation.x = 0;
    player.userData.sword.rotation.z = -0.18;
  }

  const cameraTarget = new THREE.Vector3(
    player.position.x,
    1.4,
    player.position.z + 8
  );

  camera.position.x += (player.position.x - camera.position.x) * 0.045;
  camera.position.z += (cameraTarget.z - camera.position.z) * 0.045;
  camera.lookAt(player.position.x, 1.3, player.position.z - 1.5);

  renderer.render(scene, camera);
}

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();
