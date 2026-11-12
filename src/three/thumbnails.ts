import * as THREE from 'three';
import { buildDishModel, dishRotationY, disposeModel } from './models';
import { createEnvironment, setupLights } from './environment';
import type { Dish } from '../data/menu';

export interface ThumbnailStudio {
  render: (dish: Dish) => string;
  dispose: () => void;
}

export function createThumbnailStudio(size = 700): ThumbnailStudio {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(1);
  renderer.setSize(size, size);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const environment = createEnvironment(renderer);
  scene.environment = environment;
  scene.environmentIntensity = 0.82;
  setupLights(scene);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(400, 400),
    new THREE.ShadowMaterial({ opacity: 0.34 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 800);

  function render(dish: Dish): string {
    const { group, bounds } = buildDishModel(dish.id);
    group.rotation.y = dishRotationY(dish.id);
    scene.add(group);

    const center = bounds.getCenter(new THREE.Vector3());
    center.y = bounds.min.y + (bounds.max.y - bounds.min.y) * 0.42;
    const radius = bounds.getBoundingSphere(new THREE.Sphere()).radius || 5;

    const fov = dish.view.fov ?? 30;
    camera.fov = fov;
    camera.aspect = 1;
    camera.updateProjectionMatrix();

    const fit = THREE.MathUtils.degToRad(fov);
    const distance = (radius / Math.sin(fit / 2)) * (dish.view.zoom ?? 1) * 0.9;
    const azimuth = THREE.MathUtils.degToRad(dish.view.azimuth);
    const elevation = THREE.MathUtils.degToRad(dish.view.elevation);

    camera.position.set(
      center.x + distance * Math.cos(elevation) * Math.sin(azimuth),
      center.y + distance * Math.sin(elevation),
      center.z + distance * Math.cos(elevation) * Math.cos(azimuth),
    );
    camera.lookAt(center);

    floor.position.set(center.x, bounds.min.y - 0.04, center.z);
    renderer.render(scene, camera);
    const url = renderer.domElement.toDataURL('image/png');

    scene.remove(group);
    disposeModel(group);
    return url;
  }

  function dispose(): void {
    floor.geometry.dispose();
    const material = floor.material;
    if (material instanceof THREE.Material) material.dispose();
    environment.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }

  return { render, dispose };
}
