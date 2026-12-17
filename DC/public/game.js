import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js";
import { GLTFLoader } from "https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/loaders/GLTFLoader.js";

const container = document.querySelector("#game");
const status = document.querySelector("#status");
const errorBox = document.querySelector("#error");

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bc7e8);

const camera = new THREE.PerspectiveCamera(
  60,
  window.innerWidth / window.innerHeight,
  0.1,
  300
);
camera.position.set(0, 7, 11);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xffffff, 0x526344, 2));

const sunlight = new THREE.DirectionalLight(0xffffff, 2.5);
sunlight.position.set(8, 15, 8);
sunlight.castShadow = true;
scene.add(sunlight);

const loader = new GLTFLoader();

function showError(message) {
  errorBox.hidden = false;
  errorBox.textContent = message;
}

function loadModel(url) {
  return new Promise((resolve, reject) => {
    loader.load(url, (gltf) => resolve(gltf.scene), undefined, reject);
  });
}

let player;
const keys = new Set();

window.addEventListener("keydown", (event) => {
  keys.add(event.key.toLowerCase());
});

window.addEventListener("keyup", (event) => {
  keys.delete(event.key.toLowerCase());
});

window.addEventListener("blur", () => keys.clear());

async function start() {
  try {
    const map = await loadModel("/models/forest-map.glb");
    scene.add(map);

    player = await loadModel("/models/player.glb");
    player.position.set(0, 0, 5);
    scene.add(player);

    const monster = await loadModel("/models/monster-forest.glb");
    monster.position.set(3, 0, -3);
    scene.add(monster);

    status.textContent = "Đang chơi — di chuyển bằng WASD hoặc phím mũi tên";
  } catch (error) {
    console.error(error);
    status.textContent = "Không tải được model.";
    showError(
      "Không tìm thấy model. Hãy chạy npm run build:models trong thư mục DC."
    );
  }
}

function animate() {
  requestAnimationFrame(animate);

  if (player) {
    const speed = 0.09;
    if (keys.has("w") || keys.has("arrowup")) player.position.z -= speed;
    if (keys.has("s") || keys.has("arrowdown")) player.position.z += speed;
    if (keys.has("a") || keys.has("arrowleft")) player.position.x -= speed;
    if (keys.has("d") || keys.has("arrowright")) player.position.x += speed;

    const target = new THREE.Vector3(
      player.position.x,
      player.position.y + 1,
      player.position.z
    );
    camera.position.x += (player.position.x - camera.position.x) * 0.04;
    camera.position.z += (player.position.z + 8 - camera.position.z) * 0.04;
    camera.lookAt(target);
  }

  renderer.render(scene, camera);
}

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();
start();
