import * as THREE from 'three';
import {
  addContactShadow,
  buildDishModel,
  dishRotationY,
  disposeModel,
  type DishId,
} from './models';
import { createEnvironment, setupLights } from './environment';

export type ARCapability = 'webxr' | 'camera' | 'none';
export type ARPhase = 'starting' | 'scanning' | 'placed' | 'camera' | 'studio' | 'error';

export interface ARCallbacks {
  onPhase: (phase: ARPhase) => void;
  onEnd: () => void;
}

type XRNavigator = Navigator & { xr?: XRSystem };

let capabilityPromise: Promise<ARCapability> | null = null;

export function getARCapability(): Promise<ARCapability> {
  if (!capabilityPromise) capabilityPromise = detectCapability();
  return capabilityPromise;
}

async function detectCapability(): Promise<ARCapability> {
  if (typeof window === 'undefined') return 'none';
  if (!window.isSecureContext) return 'none';
  try {
    const xr = (navigator as XRNavigator).xr;
    if (xr && (await xr.isSessionSupported('immersive-ar'))) return 'webxr';
  } catch {
    // segue para o fallback com câmera
  }
  const media = navigator.mediaDevices as MediaDevices | undefined;
  if (media && typeof media.getUserMedia === 'function') return 'camera';
  return 'none';
}

export class ARExperience {
  private readonly canvas: HTMLCanvasElement;
  private readonly callbacks: ARCallbacks;

  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(55, 1, 0.01, 60);
  private readonly model: THREE.Group;
  private readonly bounds: THREE.Box3;
  private readonly reticle: THREE.Group;
  private readonly reticlePulse = new THREE.Group();
  private readonly environment: THREE.Texture;
  private readonly baseRotation: number;

  private session: XRSession | null = null;
  private hitTestSource: XRHitTestSource | null = null;
  private stream: MediaStream | null = null;
  private video: HTMLVideoElement | null = null;
  private overlay: HTMLElement | null = null;
  private raf = 0;
  private placed = false;
  private flat = false;
  private disposed = false;
  private intentionalStop = false;
  private pointerId: number | null = null;
  private lastX = 0;

  constructor(canvas: HTMLCanvasElement, dishId: DishId, callbacks: ARCallbacks) {
    this.canvas = canvas;
    this.callbacks = callbacks;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.xr.enabled = true;
    this.renderer.xr.setReferenceSpaceType('local');

    this.environment = createEnvironment(this.renderer);
    this.scene.environment = this.environment;
    this.scene.environmentIntensity = 0.95;
    setupLights(this.scene, false);

    const built = buildDishModel(dishId);
    this.model = built.group;
    this.bounds = built.bounds;
    this.baseRotation = dishRotationY(dishId);
    addContactShadow(this.model, this.bounds);
    this.model.scale.setScalar(0.01);
    this.model.rotation.y = this.baseRotation;
    this.model.visible = false;
    this.scene.add(this.model);

    const ringMaterial = new THREE.MeshBasicMaterial({
      color: 0xffd18a,
      transparent: true,
      opacity: 0.95,
      depthTest: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.068, 0.092, 48), ringMaterial);
    ring.rotation.x = -Math.PI / 2;
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.012, 24), ringMaterial);
    dot.rotation.x = -Math.PI / 2;
    this.reticlePulse.add(ring, dot);
    this.reticle = new THREE.Group();
    this.reticle.matrixAutoUpdate = false;
    this.reticle.visible = false;
    this.reticle.add(this.reticlePulse);
    this.scene.add(this.reticle);

    window.addEventListener('resize', this.handleResize);
  }

  async startXR(overlay: HTMLElement): Promise<void> {
    const xr = (navigator as XRNavigator).xr;
    if (!xr) throw new Error('WebXR indisponível');
    this.intentionalStop = false;
    this.callbacks.onPhase('starting');

    const session = await xr.requestSession('immersive-ar', {
      requiredFeatures: ['hit-test', 'dom-overlay'],
      optionalFeatures: ['light-estimation', 'local-floor'],
      domOverlay: { root: overlay },
    });

    if (this.disposed) {
      await session.end();
      return;
    }

    this.flat = false;
    this.placed = false;
    this.model.visible = false;
    this.model.rotation.y = this.baseRotation;
    this.reticle.visible = true;
    this.session = session;
    this.overlay = overlay;
    session.addEventListener('end', this.handleSessionEnd);
    session.addEventListener('select', this.handleSelect);
    overlay.addEventListener('beforexrselect', this.blockUItoXR);

    try {
      await this.renderer.xr.setSession(session);
      const viewerSpace = await session.requestReferenceSpace('viewer');
      if (!session.requestHitTestSource) throw new Error('Hit test indisponível');
      this.hitTestSource = (await session.requestHitTestSource({ space: viewerSpace })) ?? null;
    } catch (error) {
      await this.stop();
      throw error;
    }

    this.reticle.visible = true;
    this.callbacks.onPhase('scanning');
    this.renderer.setAnimationLoop(this.renderXR);
  }

  async startCamera(video: HTMLVideoElement): Promise<void> {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('Câmera indisponível');
    this.intentionalStop = false;
    this.callbacks.onPhase('starting');
    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: { ideal: 'environment' },
        width: { ideal: 1920 },
        height: { ideal: 1080 },
      },
    });
    if (this.disposed) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }

    this.stream = stream;
    this.video = video;
    video.srcObject = stream;
    video.muted = true;
    video.playsInline = true;
    await video.play().catch(() => undefined);

    this.enterFlatMode('camera');
  }

  startStudio(): void {
    this.enterFlatMode('studio');
  }

  private enterFlatMode(phase: 'camera' | 'studio'): void {
    this.flat = true;
    this.renderer.xr.enabled = false;
    this.model.visible = true;
    this.model.rotation.y = this.baseRotation;
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    this.canvas.addEventListener('pointerup', this.handlePointerUp);
    this.canvas.addEventListener('pointercancel', this.handlePointerUp);

    this.layoutFlat();
    this.callbacks.onPhase(phase);
    this.startFlatLoop();
  }

  private layoutFlat(): void {
    const size = this.bounds.getSize(new THREE.Vector3()).multiplyScalar(0.01);
    const width = this.canvas.clientWidth || window.innerWidth;
    const height = this.canvas.clientHeight || window.innerHeight;
    if (!width || !height) return;

    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.fov = 55;
    this.camera.updateProjectionMatrix();

    const maxDim = Math.max(size.x, size.z) || 0.15;
    const vFov = THREE.MathUtils.degToRad(this.camera.fov);
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * this.camera.aspect);
    const fill = 0.62;
    const distance = THREE.MathUtils.clamp(
      maxDim / 2 / Math.tan((hFov * fill) / 2),
      0.36,
      1.5,
    );
    const targetY = -0.075;
    this.camera.position.set(0, 0.05, 0);
    this.camera.lookAt(0, targetY, -distance);
    this.model.position.set(0, targetY - size.y / 2, -distance);
  }

  private startFlatLoop(): void {
    cancelAnimationFrame(this.raf);
    const loop = () => {
      if (this.disposed) return;
      this.renderer.render(this.scene, this.camera);
      this.raf = requestAnimationFrame(loop);
    };
    loop();
  }

  private renderXR = (time: number, frame?: XRFrame): void => {
    if (!frame) {
      this.renderer.render(this.scene, this.camera);
      return;
    }

    const referenceSpace = this.renderer.xr.getReferenceSpace();
    if (this.hitTestSource && referenceSpace && !this.placed) {
      const results = frame.getHitTestResults(this.hitTestSource);
      if (results.length > 0) {
        const pose = results[0].getPose(referenceSpace);
        if (pose) {
          this.reticle.visible = true;
          this.reticle.matrix.fromArray(pose.transform.matrix);
          this.reticlePulse.scale.setScalar(1 + Math.sin(time * 0.004) * 0.06);
        } else {
          this.reticle.visible = false;
        }
      } else {
        this.reticle.visible = false;
      }
    }

    this.renderer.render(this.scene, this.camera);
  };

  private handleSelect = (): void => {
    if (this.placed || !this.reticle.visible) return;
    const position = new THREE.Vector3().setFromMatrixPosition(this.reticle.matrix);
    this.model.position.copy(position);
    const cameraPosition = new THREE.Vector3().setFromMatrixPosition(this.camera.matrixWorld);
    const angle = Math.atan2(cameraPosition.x - position.x, cameraPosition.z - position.z);
    this.model.rotation.y = angle + this.baseRotation;
    this.model.visible = true;
    this.placed = true;
    this.reticle.visible = false;
    this.callbacks.onPhase('placed');
  };

  private blockUItoXR = (event: Event): void => {
    const target = event.target;
    if (target instanceof Element && target.closest('button, a, [data-ar-ui]')) {
      event.preventDefault();
    }
  };

  reposition(): void {
    if (!this.flat) {
      this.placed = false;
      this.model.visible = false;
      this.reticle.visible = true;
      this.callbacks.onPhase('scanning');
    }
  }

  rotate(degrees: number): void {
    this.model.rotation.y += THREE.MathUtils.degToRad(degrees);
  }

  get isFlat(): boolean {
    return this.flat;
  }

  private handlePointerDown = (event: PointerEvent): void => {
    this.pointerId = event.pointerId;
    this.lastX = event.clientX;
    this.canvas.setPointerCapture(event.pointerId);
  };

  private handlePointerMove = (event: PointerEvent): void => {
    if (event.pointerId !== this.pointerId) return;
    const delta = event.clientX - this.lastX;
    this.lastX = event.clientX;
    this.model.rotation.y += delta * 0.012;
  };

  private handlePointerUp = (event: PointerEvent): void => {
    if (this.pointerId !== event.pointerId) return;
    this.pointerId = null;
  };

  private handleResize = (): void => {
    if (this.flat) this.layoutFlat();
  };

  private handleSessionEnd = (): void => {
    this.hitTestSource?.cancel?.();
    this.hitTestSource = null;
    this.session = null;
    this.renderer.setAnimationLoop(null);
    if (this.overlay) {
      this.overlay.removeEventListener('beforexrselect', this.blockUItoXR);
      this.overlay = null;
    }
    if (!this.intentionalStop && !this.disposed) {
      this.callbacks.onEnd();
    }
  };

  async stop(): Promise<void> {
    this.intentionalStop = true;
    if (this.session) {
      const session = this.session;
      this.session = null;
      try {
        await session.end();
      } catch {
        // sessão já encerrada
      }
      session.removeEventListener('end', this.handleSessionEnd);
      session.removeEventListener('select', this.handleSelect);
    }
    if (this.overlay) {
      this.overlay.removeEventListener('beforexrselect', this.blockUItoXR);
      this.overlay = null;
    }
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    void this.stop();
    cancelAnimationFrame(this.raf);
    this.renderer.setAnimationLoop(null);
    window.removeEventListener('resize', this.handleResize);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerup', this.handlePointerUp);
    this.canvas.removeEventListener('pointercancel', this.handlePointerUp);

    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }
    if (this.video) {
      this.video.srcObject = null;
      this.video = null;
    }

    this.scene.remove(this.model);
    disposeModel(this.model);
    this.reticle.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      object.geometry.dispose();
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials) material.dispose();
    });
    this.environment.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
