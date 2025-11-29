import GUI from "lil-gui";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";

import fireFliesVertexShader from "./shaders/fireflies/vertex.glsl";
import fireFliesFragmentShader from "./shaders/fireflies/fragment.glsl";
import portalVertexShader from "./shaders/portal/vertex.glsl";
import portalFragmentShader from "./shaders/portal/fragment.glsl";

/**
 * Debug GUI
 */
const debugObject = {};
const gui = new GUI({
  width: window.innerWidth < 768 ? 250 : 400,
  title: "Debug Controls",
});

// Close by default
gui.close();

// Mobile GUI scaling
function updateGuiSize() {
  if (window.innerWidth < 768) {
    gui.domElement.style.transform = "scale(0.8)";
    gui.domElement.style.transformOrigin = "top left";
    gui.width = 250;
  } else {
    gui.domElement.style.transform = "scale(1)";
    gui.width = 400;
  }
}
updateGuiSize();
window.addEventListener("resize", updateGuiSize);

/**
 * Canvas & Scene
 */
const canvas = document.querySelector("canvas.webgl");
const scene = new THREE.Scene();

/**
 * Loaders
 */
const textureLoader = new THREE.TextureLoader();
const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath("draco/");
const gltfLoader = new GLTFLoader();
gltfLoader.setDRACOLoader(dracoLoader);

/**
 * Textures
 */
const bakedTexture = textureLoader.load("baked.jpg");
bakedTexture.flipY = false;
bakedTexture.colorSpace = THREE.SRGBColorSpace;

/**
 * Materials
 */
const bakedMaterial = new THREE.MeshBasicMaterial({ map: bakedTexture });
const poleLightMaterial = new THREE.MeshBasicMaterial({ color: 0xffffe5 });

debugObject.portalColorStart = "#a676d6";
debugObject.portalColorEnd = "#0b627f";

const portalLightMaterial = new THREE.ShaderMaterial({
  vertexShader: portalVertexShader,
  fragmentShader: portalFragmentShader,
  transparent: true,
  uniforms: {
    uTime: { value: 0 },
    uStartColor: { value: new THREE.Color(debugObject.portalColorStart) },
    uEndColor: { value: new THREE.Color(debugObject.portalColorEnd) },
  },
});

gui.addColor(debugObject, "portalColorStart").onChange(() => {
  portalLightMaterial.uniforms.uStartColor.value.set(
    debugObject.portalColorStart
  );
});
gui.addColor(debugObject, "portalColorEnd").onChange(() => {
  portalLightMaterial.uniforms.uEndColor.value.set(debugObject.portalColorEnd);
});

/**
 * Model
 */
gltfLoader.load("portal.glb", (gltf) => {
  gltf.scene.traverse((child) => {
    if (child.isMesh) {
      child.material = bakedMaterial;
    }
  });

  const bakedMesh = gltf.scene.children.find((c) => c.name === "baked");
  const portalLightMesh = gltf.scene.children.find(
    (c) => c.name === "portalLight"
  );
  const poleLightAMesh = gltf.scene.children.find(
    (c) => c.name === "poleLightA"
  );
  const poleLightBMesh = gltf.scene.children.find(
    (c) => c.name === "poleLightB"
  );

  if (bakedMesh) bakedMesh.material = bakedMaterial;
  if (portalLightMesh) portalLightMesh.material = portalLightMaterial; // use shader!
  if (poleLightAMesh) poleLightAMesh.material = poleLightMaterial;
  if (poleLightBMesh) poleLightBMesh.material = poleLightMaterial;

  scene.add(gltf.scene);
});

/**
 * Fireflies
 */
const firefliesCount = 30;
const firefliesGeometry = new THREE.BufferGeometry();
const positions = new Float32Array(firefliesCount * 3);
const scales = new Float32Array(firefliesCount);

for (let i = 0; i < firefliesCount; i++) {
  positions[i * 3 + 0] = (Math.random() - 0.5) * 4;
  positions[i * 3 + 1] = Math.random() * 1.5;
  positions[i * 3 + 2] = (Math.random() - 0.5) * 4;
  scales[i] = Math.random();
}

firefliesGeometry.setAttribute(
  "position",
  new THREE.BufferAttribute(positions, 3)
);
firefliesGeometry.setAttribute("aScale", new THREE.BufferAttribute(scales, 1));

const firefliesMaterial = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  vertexShader: fireFliesVertexShader,
  fragmentShader: fireFliesFragmentShader,
  uniforms: {
    uTime: { value: 0 },
    uSize: { value: 100 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
  },
});

gui
  .add(firefliesMaterial.uniforms.uSize, "value")
  .min(0)
  .max(500)
  .step(1)
  .name("Fireflies Size");

scene.add(new THREE.Points(firefliesGeometry, firefliesMaterial));

/**
 * Sizes
 */
const sizes = {
  width: window.innerWidth,
  height: window.innerHeight,
};

/**
 * Camera
 */
const camera = new THREE.PerspectiveCamera(
  45,
  sizes.width / sizes.height,
  0.1,
  100
);
scene.add(camera);

/**
 * Responsive camera logic
 */
function updateCameraForResponsive() {
  if (sizes.width < 376) {
    camera.position.set(
      8.85808711793039,
      6.819250545176801,
      9.359732750249906
    );
    camera.fov = 60;
  } else if (sizes.width < 576) {
    camera.position.set(
      7.801131692013891,
      3.2589768354992485,
      6.098930481600376
    );
    camera.fov = 55;
  } else if (sizes.width < 992) {
    camera.position.set(4.2, 2.4, 4.5);
    camera.fov = 50;
  } else {
    camera.position.set(4.8, 2.5, 4.8);
    camera.fov = 45;
  }
  camera.updateProjectionMatrix();
}
updateCameraForResponsive();

/**
 * Controls
 */
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;

/**
 * Renderer
 */
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(sizes.width, sizes.height);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;

debugObject.clearColor = "#1c1e22";
renderer.setClearColor(debugObject.clearColor);

gui.addColor(debugObject, "clearColor").onChange(() => {
  renderer.setClearColor(debugObject.clearColor);
});

/**
 * Resize
 */
window.addEventListener("resize", () => {
  sizes.width = window.innerWidth;
  sizes.height = window.innerHeight;

  updateCameraForResponsive();

  camera.aspect = sizes.width / sizes.height;
  camera.updateProjectionMatrix();

  renderer.setSize(sizes.width, sizes.height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  firefliesMaterial.uniforms.uPixelRatio.value = Math.min(
    window.devicePixelRatio,
    2
  );
});

/**
 * Loop
 */
const clock = new THREE.Clock();
const tick = () => {
  const elapsedTime = clock.getElapsedTime();

  firefliesMaterial.uniforms.uTime.value = elapsedTime;
  portalLightMaterial.uniforms.uTime.value = elapsedTime;

  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(tick);
};
tick();
