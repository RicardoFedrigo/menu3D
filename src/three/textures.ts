import * as THREE from 'three';

let noise: THREE.CanvasTexture | null = null;
let wood: THREE.CanvasTexture | null = null;
let salmon: THREE.CanvasTexture | null = null;
let shadow: THREE.CanvasTexture | null = null;

function canvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const element = document.createElement('canvas');
  element.width = size;
  element.height = size;
  const ctx = element.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D indisponível');
  return [element, ctx];
}

export function getNoiseTexture(): THREE.CanvasTexture {
  if (noise) return noise;
  const [element, ctx] = canvas(256);
  const image = ctx.createImageData(256, 256);
  for (let i = 0; i < image.data.length; i += 4) {
    const value = 170 + Math.random() * 85;
    image.data[i] = value;
    image.data[i + 1] = value;
    image.data[i + 2] = value;
    image.data[i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  ctx.globalAlpha = 0.16;
  for (let i = 0; i < 40; i += 1) {
    ctx.fillStyle = Math.random() > 0.5 ? '#000' : '#fff';
    ctx.beginPath();
    ctx.ellipse(
      Math.random() * 256,
      Math.random() * 256,
      4 + Math.random() * 22,
      3 + Math.random() * 14,
      Math.random() * Math.PI,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
  noise = new THREE.CanvasTexture(element);
  noise.wrapS = THREE.RepeatWrapping;
  noise.wrapT = THREE.RepeatWrapping;
  noise.repeat.set(2, 2);
  noise.anisotropy = 4;
  return noise;
}

export function getWoodTexture(): THREE.CanvasTexture {
  if (wood) return wood;
  const [element, ctx] = canvas(512);
  ctx.fillStyle = '#7a4826';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i += 1) {
    const y = Math.random() * 512;
    ctx.strokeStyle = Math.random() > 0.4 ? 'rgba(41, 22, 8, 0.55)' : 'rgba(226, 170, 108, 0.3)';
    ctx.lineWidth = 0.6 + Math.random() * 2.4;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 512; x += 32) {
      ctx.lineTo(x, y + Math.sin((x + i * 19) * 0.018) * (3 + Math.random() * 5));
    }
    ctx.stroke();
  }
  wood = new THREE.CanvasTexture(element);
  wood.wrapS = THREE.RepeatWrapping;
  wood.wrapT = THREE.RepeatWrapping;
  wood.repeat.set(2, 1.2);
  wood.colorSpace = THREE.SRGBColorSpace;
  wood.anisotropy = 4;
  return wood;
}

export function getSalmonTexture(): THREE.CanvasTexture {
  if (salmon) return salmon;
  const [element, ctx] = canvas(256);
  ctx.fillStyle = '#d9632e';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 170; i += 1) {
    ctx.fillStyle = `rgba(255, 205, 168, ${0.06 + Math.random() * 0.14})`;
    ctx.beginPath();
    ctx.ellipse(Math.random() * 256, Math.random() * 256, 4 + Math.random() * 16, 1 + Math.random() * 2.4, -0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 8; i += 1) {
    ctx.strokeStyle = 'rgba(255, 225, 200, 0.55)';
    ctx.lineWidth = 4 + Math.random() * 3;
    ctx.beginPath();
    ctx.moveTo(-20, 30 + i * 30);
    ctx.bezierCurveTo(80, 10 + i * 30, 170, 55 + i * 30, 276, 20 + i * 30);
    ctx.stroke();
  }
  salmon = new THREE.CanvasTexture(element);
  salmon.colorSpace = THREE.SRGBColorSpace;
  salmon.anisotropy = 4;
  return salmon;
}

export function getShadowTexture(): THREE.CanvasTexture {
  if (shadow) return shadow;
  const [element, ctx] = canvas(256);
  const gradient = ctx.createRadialGradient(128, 128, 10, 128, 128, 128);
  gradient.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
  gradient.addColorStop(0.45, 'rgba(0, 0, 0, 0.28)');
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 256);
  shadow = new THREE.CanvasTexture(element);
  return shadow;
}
