import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { buildDishModel, dishRotationY, disposeModel } from '../three/models';
import { createEnvironment, setupLights } from '../three/environment';
import type { Dish } from '../data/menu';

interface Preview3DProps {
  dish: Dish;
}

export function Preview3D({ dish }: Preview3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch {
      setFailed(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    const environment = createEnvironment(renderer);
    scene.environment = environment;
    scene.environmentIntensity = 0.85;
    setupLights(scene);

    const { group, bounds } = buildDishModel(dish.id);
    group.rotation.y = dishRotationY(dish.id);
    scene.add(group);

    const center = bounds.getCenter(new THREE.Vector3());
    center.y = bounds.min.y + (bounds.max.y - bounds.min.y) * 0.44;
    const radius = bounds.getBoundingSphere(new THREE.Sphere()).radius || 5;

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(radius * 26, radius * 26),
      new THREE.ShadowMaterial({ opacity: 0.3 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = bounds.min.y - 0.03;
    floor.receiveShadow = true;
    scene.add(floor);

    const camera = new THREE.PerspectiveCamera(dish.view.fov ?? 30, 1, 0.5, 800);
    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minPolarAngle = THREE.MathUtils.degToRad(18);
    controls.maxPolarAngle = THREE.MathUtils.degToRad(88);
    controls.target.copy(center);
    controls.autoRotateSpeed = 0.75;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    controls.autoRotate = !reduceMotion;

    let resumeTimer = 0;
    const pause = () => {
      controls.autoRotate = false;
      window.clearTimeout(resumeTimer);
    };
    const resume = () => {
      if (reduceMotion) return;
      window.clearTimeout(resumeTimer);
      resumeTimer = window.setTimeout(() => {
        controls.autoRotate = true;
      }, 3500);
    };
    controls.addEventListener('start', pause);
    controls.addEventListener('end', resume);

    const layout = () => {
      const width = container.clientWidth;
      const height = container.clientHeight;
      if (width === 0 || height === 0) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();

      const vFov = THREE.MathUtils.degToRad(camera.fov);
      const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
      const fit = Math.min(vFov, hFov);
      const distance = (radius / Math.sin(fit / 2)) * (dish.view.zoom ?? 1) * 0.9;
      const azimuth = THREE.MathUtils.degToRad(dish.view.azimuth);
      const elevation = THREE.MathUtils.degToRad(dish.view.elevation);

      camera.position.set(
        center.x + distance * Math.cos(elevation) * Math.sin(azimuth),
        center.y + distance * Math.sin(elevation),
        center.z + distance * Math.cos(elevation) * Math.cos(azimuth),
      );
      controls.minDistance = distance * 0.55;
      controls.maxDistance = distance * 1.9;
      controls.update();
    };

    layout();
    const observer = new ResizeObserver(layout);
    observer.observe(container);

    let frame = 0;
    const loop = () => {
      controls.update();
      renderer.render(scene, camera);
      frame = requestAnimationFrame(loop);
    };
    loop();
    setReady(true);

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(resumeTimer);
      observer.disconnect();
      controls.removeEventListener('start', pause);
      controls.removeEventListener('end', resume);
      controls.dispose();
      scene.remove(group);
      disposeModel(group);
      floor.geometry.dispose();
      const floorMaterial = floor.material;
      if (floorMaterial instanceof THREE.Material) floorMaterial.dispose();
      environment.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    };
  }, [dish]);

  return (
    <div
      className={`preview${ready ? ' is-ready' : ''}${failed ? ' is-failed' : ''}`}
      ref={containerRef}
    >
      <canvas ref={canvasRef} aria-label={`Prévia 3D interativa de ${dish.name}`} />
      <div className="preview-skeleton" aria-hidden="true">
        <span />
      </div>
      {failed && <p className="preview-failed">Prévia 3D indisponível neste navegador.</p>}
    </div>
  );
}
