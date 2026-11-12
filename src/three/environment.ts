import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export function createEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  return environment;
}

export function setupLights(scene: THREE.Scene, shadows = true): THREE.DirectionalLight {
  const hemisphere = new THREE.HemisphereLight(0xfff2e2, 0x2b2118, 0.5);
  scene.add(hemisphere);

  const key = new THREE.DirectionalLight(0xfff4e4, 2.1);
  key.position.set(26, 58, 38);
  key.target.position.set(0, 2, 0);
  key.castShadow = shadows;
  if (shadows) {
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -42;
    key.shadow.camera.right = 42;
    key.shadow.camera.top = 42;
    key.shadow.camera.bottom = -42;
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 160;
    key.shadow.normalBias = 0.04;
    key.shadow.bias = -0.0004;
  }
  scene.add(key);
  scene.add(key.target);

  const fill = new THREE.DirectionalLight(0xffd9b0, 0.55);
  fill.position.set(-32, 22, -18);
  scene.add(fill);

  const rim = new THREE.DirectionalLight(0xffe7c8, 0.85);
  rim.position.set(-12, 26, -42);
  scene.add(rim);

  return key;
}
