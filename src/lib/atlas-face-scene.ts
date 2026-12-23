// Draws ATLAS's face (atlas-face.ts) with three.js. Loaded only when someone opens ATLAS, so the site
// itself stays small. Throws when the browser has no WebGL; atlas-voice.tsx then shows the still logo.
import {
  AdditiveBlending,
  AmbientLight,
  BoxGeometry,
  CanvasTexture,
  DirectionalLight,
  DynamicDrawUsage,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  WebGLRenderer,
} from 'three';
import { placeCubes, RADIUS, type Cube, type Pose } from "./atlas-face";

export type FaceScene = { draw(pose: Pose, light: boolean): void; resize(px: number): void; dispose(): void };

/** The soft light behind the head. */
function glow(): CanvasTexture {
  const el = document.createElement('canvas');
  el.width = el.height = 128;
  const ctx = el.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(110, 170, 255, 0.5)');
  g.addColorStop(0.45, 'rgba(90, 140, 255, 0.15)');
  g.addColorStop(1, 'rgba(80, 120, 255, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new CanvasTexture(el);
}

export function createFaceScene(canvas: HTMLCanvasElement, cubes: Cube[]): FaceScene {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  // Always drawn at twice the size: the cubes are only a few pixels wide, also on a 1x screen
  renderer.setPixelRatio(2);
  const scene = new Scene();
  const camera = new PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.z = 26;

  const key = new DirectionalLight(0xffffff, 2.5);
  key.position.set(-6, 8, 12);
  const rim = new DirectionalLight(0x4f8dff, 3);
  rim.position.set(8, -6, -3);
  scene.add(new AmbientLight(0xd6e2f2, 1.9), key, rim);

  const halo = new Sprite(new SpriteMaterial({ map: glow(), blending: AdditiveBlending, depthWrite: false, transparent: true }));
  halo.position.z = -5;
  scene.add(halo);

  // One mesh for every cube, so it is a single draw call
  const mesh = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial({ roughness: 0.42, metalness: 0.1 }), cubes.length);
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  const colors = new Float32Array(cubes.length * 3);
  mesh.instanceColor = new InstancedBufferAttribute(colors, 3).setUsage(DynamicDrawUsage);
  const head = new Group();
  head.add(mesh);
  scene.add(head);
  // Only on a light page: a dark ball inside the orb, so the white eyes and pale cubes stand out.
  const core = new Mesh(new SphereGeometry(RADIUS - 0.5, 48, 32), new MeshBasicMaterial({ color: 0x111a2b }));
  head.add(core);

  return {
    draw(pose, light) {
      placeCubes(cubes, pose, mesh.instanceMatrix.array as Float32Array, colors);
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor!.needsUpdate = true;
      head.rotation.set(pose.head.x, pose.head.y, pose.head.z);
      head.position.y = pose.head.up;
      core.visible = light;
      // Grows once the cubes have flown in, and draws in with them while thinking (atlas-face.ts).
      core.scale.setScalar(Math.max(0.001, Math.min(1, pose.age / 1.3 - 0.2)) * (1 - 0.26 * pose.w.think));
      halo.visible = !light; // light added to white stays white
      halo.scale.setScalar(14.5 + pose.level * 1.5);
      halo.material.opacity = (0.5 + pose.level * 0.4 + pose.w.think * 0.15) * (1 - pose.w.pause * 0.7) * (1 - pose.dim * 0.7);
      renderer.render(scene, camera);
    },
    resize: (px) => renderer.setSize(px, px, false),
    dispose() {
      mesh.geometry.dispose();
      mesh.material.dispose();
      mesh.dispose();
      core.geometry.dispose();
      core.material.dispose();
      halo.material.map?.dispose();
      halo.material.dispose();
      renderer.dispose();
      // Give the graphics memory back now; browsers allow only a few 3D canvases at once
      renderer.forceContextLoss();
    },
  };
}
