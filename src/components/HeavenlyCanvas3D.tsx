import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

interface HeavenlyCanvas3DProps {
  scrollProgressRef: React.MutableRefObject<number>;
  burstSignal?: number;
  active: boolean;
}

// Reusable scratch math objects (zero GC in render loop)
const _dummy = new THREE.Object3D();
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _color = new THREE.Color();

function createSoftParticleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 248, 214, 1)');
  grad.addColorStop(0.35, 'rgba(229, 193, 93, 0.85)');
  grad.addColorStop(0.7, 'rgba(212, 175, 55, 0.25)');
  grad.addColorStop(1, 'rgba(212, 175, 55, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCloudTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 128);
  const puffs = [
    [128, 72, 58],
    [82, 78, 46],
    [176, 78, 46],
    [110, 56, 40],
    [148, 56, 42],
  ];
  for (const [cx, cy, r] of puffs) {
    const g = ctx.createRadialGradient(cx, cy - r * 0.2, 4, cx, cy, r);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
    g.addColorStop(0.55, 'rgba(255, 253, 245, 0.42)');
    g.addColorStop(1, 'rgba(220, 235, 245, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildCompositeGoldenCross(goldMat: THREE.MeshPhysicalMaterial, accentMat: THREE.MeshStandardMaterial, glowMat: THREE.MeshBasicMaterial): THREE.Group {
  const group = new THREE.Group();

  // Extruded beveled vertical beam
  const vShape = new THREE.Shape();
  vShape.moveTo(-0.22, -2.2);
  vShape.lineTo(0.22, -2.2);
  vShape.lineTo(0.18, 2.2);
  vShape.lineTo(-0.18, 2.2);
  vShape.closePath();

  const extrudeSettings = { depth: 0.22, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 4 };
  const vBeam = new THREE.Mesh(new THREE.ExtrudeGeometry(vShape, extrudeSettings), goldMat);
  vBeam.geometry.center();
  vBeam.position.set(0, 0.2, 0);
  vBeam.castShadow = true;
  group.add(vBeam);

  // Horizontal beam
  const hShape = new THREE.Shape();
  hShape.moveTo(-1.45, -0.17);
  hShape.lineTo(1.45, -0.17);
  hShape.lineTo(1.45, 0.17);
  hShape.lineTo(-1.45, 0.17);
  hShape.closePath();
  const hBeam = new THREE.Mesh(new THREE.ExtrudeGeometry(hShape, extrudeSettings), goldMat);
  hBeam.geometry.center();
  hBeam.position.set(0, 0.92, 0);
  hBeam.castShadow = true;
  group.add(hBeam);

  // Stepped marble-accent plinth base (bottom-center grounded)
  const step1 = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.08, 0.24, 32), accentMat);
  step1.position.y = -2.02;
  group.add(step1);
  const step2 = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 0.22, 32), goldMat);
  step2.position.y = -1.8;
  group.add(step2);

  // Flared ornamental finials at ends
  const finialGeo = new THREE.OctahedronGeometry(0.18, 1);
  const finials = [
    [0, 2.52, 0],
    [-1.6, 0.92, 0],
    [1.6, 0.92, 0],
  ];
  finials.forEach(([x, y, z]) => {
    const f = new THREE.Mesh(finialGeo, goldMat);
    f.position.set(x, y, z);
    group.add(f);
  });

  // Concentric halo rings behind cross intersection
  const haloInner = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.028, 12, 64), goldMat);
  haloInner.position.set(0, 0.92, -0.18);
  group.add(haloInner);

  const haloOuter = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.016, 12, 72), glowMat);
  haloOuter.position.set(0, 0.92, -0.25);
  group.add(haloOuter);

  // Radiant center medallion
  const med = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 24), glowMat);
  med.scale.set(1, 1, 0.55);
  med.position.set(0, 0.92, 0.17);
  group.add(med);

  // Subtle volumetric ray fan behind the cross
  const rayGeo = new THREE.ConeGeometry(0.32, 6.2, 6, 1, true);
  rayGeo.translate(0, 3.1, 0);
  const rayGroup = new THREE.Group();
  rayGroup.position.set(0, 0.92, -0.5);
  for (let i = 0; i < 12; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffe8a3,
      transparent: true,
      opacity: i % 2 === 0 ? 0.16 : 0.09,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const ray = new THREE.Mesh(rayGeo, mat);
    ray.rotation.z = (i / 12) * Math.PI * 2;
    ray.scale.set(1, i % 2 === 0 ? 1.15 : 0.85, 0.1);
    rayGroup.add(ray);
  }
  group.add(rayGroup);
  group.userData.rayGroup = rayGroup;
  group.userData.haloInner = haloInner;
  group.userData.haloOuter = haloOuter;

  return group;
}

function buildGoldenArch(goldMat: THREE.MeshPhysicalMaterial, marbleMat: THREE.MeshStandardMaterial): THREE.Group {
  const archGroup = new THREE.Group();

  // Left & right classical columns
  const colGeo = new THREE.CylinderGeometry(0.24, 0.28, 4.4, 20);
  const capGeo = new THREE.BoxGeometry(0.7, 0.25, 0.7);
  const baseGeo = new THREE.BoxGeometry(0.78, 0.35, 0.78);

  [-3.8, 3.8].forEach((x) => {
    const col = new THREE.Mesh(colGeo, marbleMat);
    col.position.set(x, -0.1, 0);
    archGroup.add(col);

    const cap = new THREE.Mesh(capGeo, goldMat);
    cap.position.set(x, 2.2, 0);
    archGroup.add(cap);

    const base = new THREE.Mesh(baseGeo, goldMat);
    base.position.set(x, -2.35, 0);
    archGroup.add(base);
  });

  // Grand golden semicircular arch
  const archTorus = new THREE.Mesh(new THREE.TorusGeometry(3.8, 0.16, 16, 64, Math.PI), goldMat);
  archTorus.position.set(0, 2.2, 0);
  archGroup.add(archTorus);

  // Inner filigree trim arch
  const innerArch = new THREE.Mesh(new THREE.TorusGeometry(3.45, 0.05, 12, 64, Math.PI), goldMat);
  innerArch.position.set(0, 2.2, 0.05);
  archGroup.add(innerArch);

  // Floral clusters along the arch corners (ivory lilies + pastel blue hydrangeas + sage leaves)
  const petalWhite = new THREE.MeshStandardMaterial({ color: 0xfffdf5, roughness: 0.78, metalness: 0.0 });
  const petalBlue = new THREE.MeshStandardMaterial({ color: 0xcbe2f2, roughness: 0.8, metalness: 0.0 });
  const sageLeaf = new THREE.MeshStandardMaterial({ color: 0x99ab92, roughness: 0.85, metalness: 0.0 });

  const blossomPositions = [
    [-3.65, 2.3], [-3.2, 3.4], [-2.4, 4.35],
    [3.65, 2.3], [3.2, 3.4], [2.4, 4.35],
    [-3.85, -1.7], [3.85, -1.7],
  ];
  blossomPositions.forEach(([x, y], idx) => {
    const cluster = new THREE.Group();
    cluster.position.set(x, y, 0.25);
    for (let k = 0; k < 5; k++) {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(0.18 + (k % 2) * 0.07, 10, 10),
        (k + idx) % 3 === 0 ? petalBlue : petalWhite
      );
      m.position.set(Math.cos(k * 1.25) * 0.24, Math.sin(k * 1.25) * 0.2, (k % 2) * 0.12);
      cluster.add(m);
    }
    for (let l = 0; l < 4; l++) {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), sageLeaf);
      leaf.scale.set(1.6, 0.45, 0.4);
      leaf.rotation.z = l * 1.4;
      leaf.position.set(Math.cos(l * 1.6) * 0.36, Math.sin(l * 1.6) * 0.26, -0.05);
      cluster.add(leaf);
    }
    archGroup.add(cluster);
  });

  return archGroup;
}

function buildWhiteDove(wingMat: THREE.MeshStandardMaterial, bodyMat: THREE.MeshStandardMaterial): THREE.Group {
  const dove = new THREE.Group();
  // Streamlined body
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.36, 8, 12), bodyMat);
  body.rotation.x = Math.PI / 2;
  dove.add(body);

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 12), bodyMat);
  head.position.set(0, 0.08, 0.26);
  dove.add(head);

  // Fan tail
  const tailGeo = new THREE.ConeGeometry(0.18, 0.32, 6);
  tailGeo.scale(1, 1, 0.18);
  const tail = new THREE.Mesh(tailGeo, wingMat);
  tail.rotation.x = -Math.PI / 2;
  tail.position.set(0, 0.02, -0.34);
  dove.add(tail);

  // Left & right hinged wings
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.quadraticCurveTo(0.28, 0.18, 0.62, 0.06);
  wingShape.quadraticCurveTo(0.45, -0.18, 0.16, -0.2);
  wingShape.closePath();
  const wingGeo = new THREE.ShapeGeometry(wingShape);

  const leftWingPivot = new THREE.Group();
  const lw = new THREE.Mesh(wingGeo, wingMat);
  lw.rotation.x = -Math.PI / 2;
  leftWingPivot.add(lw);
  leftWingPivot.position.set(0.05, 0.06, 0.02);
  dove.add(leftWingPivot);

  const rightWingPivot = new THREE.Group();
  const rw = new THREE.Mesh(wingGeo, wingMat);
  rw.rotation.x = -Math.PI / 2;
  rw.scale.x = -1;
  rightWingPivot.add(rw);
  rightWingPivot.position.set(-0.05, 0.06, 0.02);
  dove.add(rightWingPivot);

  dove.userData.leftWing = leftWingPivot;
  dove.userData.rightWing = rightWingPivot;
  return dove;
}

export function HeavenlyCanvas3D({ scrollProgressRef, burstSignal = 0, active }: HeavenlyCanvas3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef(active);
  const burstRef = useRef(0);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    if (burstSignal > 0) {
      burstRef.current = 1.0;
    }
  }, [burstSignal]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Quietly probe WebGL availability BEFORE invoking THREE.WebGLRenderer so
    // browsers with disabled/sandboxed WebGL never emit THREE console errors.
    const webglProbe = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl =
          probeCanvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
          probeCanvas.getContext('webgl', { failIfMajorPerformanceCaveat: false });
        if (!gl) return { available: false as const, isSoftwareGl: false };
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param) ?? '');
        const isSoft = /SwiftShader|llvmpipe|softpipe|Software|Basic Render|Disabled/i.test(gpu);
        const disabled = /Disabled/i.test(gpu);
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return { available: !disabled, isSoftwareGl: isSoft };
      } catch {
        return { available: false as const, isSoftwareGl: false };
      }
    })();

    // Graceful luminous 2D Canvas animation when WebGL is disabled in the browser
    if (!webglProbe.available) {
      const canvas = document.createElement('canvas');
      canvas.style.display = 'block';
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      container.appendChild(canvas);
      const ctx = canvas.getContext('2d');
      if (!ctx) return () => {
        if (canvas.parentNode === container) container.removeChild(canvas);
      };

      const resize2D = () => {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      };
      resize2D();
      window.addEventListener('resize', resize2D);

      const pointer2D = { x: 0, y: 0 };
      const onPointer2D = (e: PointerEvent) => {
        pointer2D.x = (e.clientX / window.innerWidth) * 2 - 1;
        pointer2D.y = (e.clientY / window.innerHeight) * 2 - 1;
      };
      window.addEventListener('pointermove', onPointer2D, { passive: true });

      const particles2D = Array.from({ length: 90 }).map(() => ({
        x: Math.random(),
        y: Math.random(),
        r: 2.2 + Math.random() * 5.2,
        speed: 0.022 + Math.random() * 0.042,
        phase: Math.random() * Math.PI * 2,
      }));

      const petals2D = Array.from({ length: 42 }).map((_, i) => ({
        x: Math.random(),
        y: Math.random(),
        size: 6 + Math.random() * 8,
        speed: 0.032 + Math.random() * 0.052,
        drift: 0.022 + Math.random() * 0.036,
        rot: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 1.8,
        blue: i % 4 === 0,
      }));

      const clouds2D = Array.from({ length: 7 }).map((_, i) => ({
        x: (i / 7) * 1.25 - 0.12,
        y: 0.14 + (i % 4) * 0.21,
        scale: 0.75 + (i % 3) * 0.42,
        speed: 0.008 + (i % 3) * 0.005,
        alpha: 0.26 + (i % 2) * 0.12,
      }));

      const doves2D = Array.from({ length: 6 }).map((_, i) => ({
        x: (i * 0.21) % 1.2 - 0.1,
        y: 0.14 + (i % 4) * 0.16,
        speed: 0.028 + (i % 3) * 0.011,
        scale: 0.72 + (i % 3) * 0.26,
        phase: i * 1.35,
        dir: i % 2 === 0 ? 1 : -1,
      }));

      const drawDove = (x: number, y: number, scale: number, flap: number, dir: number) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(dir * scale, scale);

        // Soft warm shadow glow behind white dove for crisp contrast
        ctx.shadowColor = 'rgba(20, 36, 61, 0.16)';
        ctx.shadowBlur = 10;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';

        // Left & right sweeping wings
        const wingY = Math.sin(flap) * 16;
        ctx.beginPath();
        ctx.moveTo(-2, 0);
        ctx.quadraticCurveTo(-18, -22 + wingY, -38, -14 + wingY * 1.3);
        ctx.quadraticCurveTo(-24, 4 + wingY * 0.3, -4, 5);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(2, -2);
        ctx.quadraticCurveTo(10, -20 + wingY * 0.85, 26, -18 + wingY * 1.1);
        ctx.quadraticCurveTo(16, -2, 6, 3);
        ctx.closePath();
        ctx.fill();

        // Body & tail
        ctx.beginPath();
        ctx.ellipse(2, 2, 13, 5.5, -0.15, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(-8, 2);
        ctx.lineTo(-22, 10);
        ctx.lineTo(-18, 0);
        ctx.closePath();
        ctx.fill();

        // Head
        ctx.beginPath();
        ctx.arc(14, -2, 4.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      };

      const drawCloud = (cx: number, cy: number, scale: number, alpha: number) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(scale, scale);
        const puffs = [
          [0, 0, 74],
          [-62, 14, 54],
          [66, 16, 58],
          [-26, -22, 48],
          [32, -18, 46],
        ];
        for (const [px, py, pr] of puffs) {
          const g = ctx.createRadialGradient(px, py - pr * 0.2, 6, px, py, pr);
          g.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
          g.addColorStop(0.55, `rgba(255, 253, 245, ${(alpha * 0.55).toFixed(3)})`);
          g.addColorStop(1, 'rgba(255, 253, 245, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(px, py, pr, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      };

      let raf2D = 0;
      let disposed2D = false;
      let last2D = performance.now();
      let smoothScroll2D = scrollProgressRef.current;
      const prefersReducedMotion =
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const lerpRgba = (a: number[], b: number[], t: number, alpha: number) =>
        `rgba(${Math.round(a[0] + (b[0] - a[0]) * t)}, ${Math.round(a[1] + (b[1] - a[1]) * t)}, ${Math.round(a[2] + (b[2] - a[2]) * t)}, ${alpha})`;

      const drawCrossGlow = (cx: number, cy: number, scale: number, glowAlpha: number) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(scale, scale);

        const aura = ctx.createRadialGradient(0, -18, 6, 0, -18, 175);
        aura.addColorStop(0, `rgba(255, 246, 200, ${(glowAlpha * 0.78).toFixed(2)})`);
        aura.addColorStop(0.45, `rgba(212, 175, 55, ${(glowAlpha * 0.28).toFixed(2)})`);
        aura.addColorStop(1, 'rgba(212, 175, 55, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, -18, 175, 0, Math.PI * 2);
        ctx.fill();

        const g = ctx.createLinearGradient(-40, -110, 40, 120);
        g.addColorStop(0, `rgba(176, 138, 46, ${(glowAlpha * 0.42).toFixed(2)})`);
        g.addColorStop(0.48, `rgba(248, 224, 132, ${(glowAlpha * 0.65).toFixed(2)})`);
        g.addColorStop(1, `rgba(162, 124, 36, ${(glowAlpha * 0.36).toFixed(2)})`);

        ctx.fillStyle = g;
        ctx.shadowColor = 'rgba(212, 175, 55, 0.5)';
        ctx.shadowBlur = 24;
        // Vertical beam
        ctx.beginPath();
        ctx.roundRect(-10, -108, 20, 228, 6);
        ctx.fill();
        // Horizontal beam
        ctx.beginPath();
        ctx.roundRect(-72, -48, 144, 18, 6);
        ctx.fill();

        // Center sunburst rosette
        ctx.shadowBlur = 16;
        ctx.fillStyle = `rgba(255, 249, 214, ${(glowAlpha * 0.85).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(0, -39, 13, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      };

      const draw2D = (now: number) => {
        if (disposed2D) return;
        const dt = Math.min((now - last2D) / 1000, 0.05);
        last2D = now;
        const t = now * 0.001;
        const w = canvas.width;
        const h = canvas.height;

        // Smooth exponential damping toward exact scroll progress (reverses cleanly when scrolling up)
        const targetS = scrollProgressRef.current;
        smoothScroll2D += (targetS - smoothScroll2D) * Math.min(1, dt * 6.5);
        const s = smoothScroll2D;

        ctx.clearRect(0, 0, w, h);

        // 1. Scroll-driven atmospheric tint wash (Dawn -> Sanctuary Gold -> Warm Scripture -> Heavenly Glory)
        const topColor =
          s < 0.5
            ? lerpRgba([220, 235, 245], [247, 236, 206], s * 2, 0.16)
            : lerpRgba([247, 236, 206], [218, 234, 246], (s - 0.5) * 2, 0.16);
        const botColor =
          s < 0.5
            ? lerpRgba([255, 253, 245], [255, 245, 220], s * 2, 0.24)
            : lerpRgba([255, 245, 220], [252, 236, 188], (s - 0.5) * 2, 0.24);

        const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
        skyGrad.addColorStop(0, topColor);
        skyGrad.addColorStop(1, botColor);
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, w, h);

        // 2. Scroll-choreographed sunbeam origin & golden cross camera fly-in
        const hx = w * 0.5 + pointer2D.x * 32 + Math.sin(s * Math.PI * 2.2) * (w * 0.14);
        const hy = h * (0.24 + s * 0.18 - Math.sin(s * Math.PI) * 0.1) + pointer2D.y * 22;
        const maxDim = Math.max(w, h);

        const halo = ctx.createRadialGradient(hx, hy, 8, hx, hy, maxDim * (0.44 + s * 0.12));
        halo.addColorStop(0, 'rgba(255, 246, 200, 0.78)');
        halo.addColorStop(0.28, 'rgba(212, 175, 55, 0.34)');
        halo.addColorStop(0.65, 'rgba(220, 235, 245, 0.08)');
        halo.addColorStop(1, 'rgba(212, 175, 55, 0)');
        ctx.fillStyle = halo;
        ctx.fillRect(0, 0, w, h);

        // 3. Rotating volumetric golden light rays directly coupled to scroll + gentle ambient spin
        ctx.save();
        ctx.translate(hx, hy);
        const rayAngle = (prefersReducedMotion ? 0 : t * 0.03) + s * Math.PI * 1.45;
        ctx.rotate(rayAngle);
        const rayAlphaBoost = 0.24 + Math.sin(s * Math.PI) * 0.16 + (s > 0.78 ? (s - 0.78) * 0.8 : 0);
        for (let i = 0; i < 16; i++) {
          ctx.rotate((Math.PI * 2) / 16);
          const rg = ctx.createLinearGradient(0, 0, 0, maxDim * 0.58);
          rg.addColorStop(
            0,
            i % 2 === 0
              ? `rgba(244, 214, 118, ${Math.min(0.48, rayAlphaBoost + 0.1).toFixed(2)})`
              : `rgba(255, 248, 216, ${Math.min(0.36, rayAlphaBoost).toFixed(2)})`
          );
          rg.addColorStop(1, 'rgba(255, 238, 175, 0)');
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.moveTo(-14, 0);
          ctx.lineTo(14, 0);
          ctx.lineTo(86, maxDim * 0.58);
          ctx.lineTo(-86, maxDim * 0.58);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        // 4. Concentric golden architectural halo rings rotating strongly with scroll
        ctx.save();
        ctx.translate(hx, hy);
        const ringScale = 0.86 + s * 0.42;
        ctx.scale(ringScale, ringScale);

        ctx.rotate(s * Math.PI * 1.8 + (prefersReducedMotion ? 0 : t * 0.05));
        ctx.strokeStyle = 'rgba(212, 175, 55, 0.36)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 145, 0, Math.PI * 2);
        ctx.stroke();

        ctx.rotate(-s * Math.PI * 3.1 - (prefersReducedMotion ? 0 : t * 0.08));
        ctx.setLineDash([10, 14]);
        ctx.strokeStyle = 'rgba(184, 155, 94, 0.42)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, 198, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Compass starlight ticks on outer ring
        for (let k = 0; k < 8; k++) {
          const ang = (k / 8) * Math.PI * 2;
          ctx.fillStyle = 'rgba(212, 175, 55, 0.55)';
          ctx.beginPath();
          ctx.arc(Math.cos(ang) * 198, Math.sin(ang) * 198, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // 5. Scroll-driven radiant Golden Cross silhouette ascending/enlarging toward closing chapter
        const crossScale = 0.72 + Math.sin(s * Math.PI) * 0.24 + s * 0.32;
        const crossGlow = 0.42 + Math.abs(Math.sin(s * Math.PI)) * 0.35 + (s > 0.75 ? (s - 0.75) * 0.9 : 0);
        drawCrossGlow(hx, hy + 28, crossScale, Math.min(1, crossGlow));

        // 6. Multi-depth parallax clouds drifting with BOTH time and scroll depth
        clouds2D.forEach((c, idx) => {
          if (!prefersReducedMotion) {
            c.x += dt * c.speed;
            if (c.x > 1.28) c.x = -0.28;
          }
          const depthFactor = 0.14 + (idx % 3) * 0.18;
          const parallaxX = (idx % 2 === 0 ? 1 : -1) * s * 0.26 * (1 + (idx % 3) * 0.45);
          const drawX = (((c.x + parallaxX) % 1.56) + 1.56) % 1.56 - 0.28;
          const cy = (c.y - (s - 0.5) * depthFactor) * h;
          drawCloud(drawX * w, cy, c.scale * (1 + s * 0.18), c.alpha);
        });

        // 7. Graceful white doves gliding dynamically on scroll-linked flight arcs
        doves2D.forEach((d, idx) => {
          if (!prefersReducedMotion) {
            d.x += dt * d.speed * 0.55 * d.dir;
          }
          const scrollArcX = s * 0.85 * d.dir;
          const wrappedX = (((d.x + scrollArcX) % 1.36) + 1.36) % 1.36 - 0.18;
          const arcY = d.y - Math.sin((wrappedX + 0.1) * Math.PI) * 0.12 + Math.sin(s * Math.PI * 2 + idx) * 0.06;
          const dy = (arcY + Math.sin(t * 1.15 + d.phase) * 0.02) * h;
          drawDove(
            wrappedX * w,
            dy,
            d.scale * (0.9 + Math.sin(s * Math.PI) * 0.25),
            t * 5.8 + d.phase + s * 10,
            d.dir
          );
        });

        // 8. Depth-parallax shimmering golden particles rushing gently past as you scroll
        particles2D.forEach((p, idx) => {
          if (!prefersReducedMotion) {
            p.y -= dt * p.speed * (1 + burstRef.current * 2.2);
            if (p.y < -0.05) p.y = 1.05;
          }
          const depth = 0.45 + (idx % 5) * 0.35;
          const scrollOffsetY = s * depth * 0.9;
          const wrappedY = (((p.y - scrollOffsetY) % 1.16) + 1.16) % 1.16 - 0.08;
          const radialSpread = 1 + (s - 0.5) * 0.18 * (depth - 0.6);
          const px = w * 0.5 + (p.x - 0.5) * w * radialSpread + Math.sin(t * 0.7 + p.phase) * 14;
          const py = wrappedY * h;
          const alpha = 0.46 + Math.sin(t * 1.9 + p.phase) * 0.36;
          const rad = p.r * (2.2 + depth * 0.85);
          const g = ctx.createRadialGradient(px, py, 0, px, py, rad);
          g.addColorStop(0, `rgba(255, 249, 210, ${Math.min(1, alpha).toFixed(2)})`);
          g.addColorStop(0.42, `rgba(212, 175, 55, ${(alpha * 0.62).toFixed(2)})`);
          g.addColorStop(1, 'rgba(212, 175, 55, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(px, py, rad, 0, Math.PI * 2);
          ctx.fill();
        });

        // 9. Tumbling ivory & pastel-blue petals driven by both gravity & scroll velocity
        petals2D.forEach((pt, idx) => {
          if (!prefersReducedMotion) {
            pt.y += dt * pt.speed * (1 + burstRef.current * 2.4);
            pt.rot += dt * pt.spin;
          }
          const depth = 0.55 + (idx % 4) * 0.28;
          const wrappedY = (((pt.y + s * depth * 0.72) % 1.2) + 1.2) % 1.2 - 0.1;
          const px = (pt.x + Math.sin(t * 0.85 + pt.rot + s * 4) * pt.drift) * w;
          const py = wrappedY * h;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(pt.rot + s * Math.PI * 2.2 * (idx % 2 === 0 ? 1 : -1));
          ctx.shadowColor = 'rgba(184, 155, 94, 0.25)';
          ctx.shadowBlur = 5;
          ctx.fillStyle = pt.blue
            ? 'rgba(214, 232, 246, 0.9)'
            : 'rgba(255, 253, 245, 0.95)';
          ctx.beginPath();
          ctx.ellipse(0, 0, pt.size, pt.size * 0.62, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });

        if (burstRef.current > 0) {
          burstRef.current = Math.max(0, burstRef.current - dt * 0.45);
        }

        if (!prefersReducedMotion) {
          raf2D = requestAnimationFrame(draw2D);
        }
      };

      raf2D = requestAnimationFrame(draw2D);

      return () => {
        disposed2D = true;
        cancelAnimationFrame(raf2D);
        window.removeEventListener('resize', resize2D);
        window.removeEventListener('pointermove', onPointer2D);
        if (canvas.parentNode === container) container.removeChild(canvas);
      };
    }

    const isSoftwareGl = webglProbe.isSoftwareGl;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0xeaf2f7, 0.032);

    // Studio RoomEnvironment for crisp gold metallic reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 120);
    camera.position.set(0, 1.4, 13.5);

    // Warm/Cool heavenly 3-point lighting rig
    const hemiLight = new THREE.HemisphereLight(0xdcebf5, 0xf8f1e2, 1.15);
    scene.add(hemiLight);

    const keySun = new THREE.DirectionalLight(0xfff1cc, 2.2);
    keySun.position.set(7, 11, 9);
    keySun.castShadow = !isSoftwareGl;
    keySun.shadow.mapSize.width = 1024;
    keySun.shadow.mapSize.height = 1024;
    keySun.shadow.bias = -0.0005;
    keySun.shadow.normalBias = 0.02;
    scene.add(keySun);

    const rimLight = new THREE.DirectionalLight(0xffe194, 1.2);
    rimLight.position.set(-6, 5, -10);
    scene.add(rimLight);

    // PBR Materials
    const goldMat = new THREE.MeshPhysicalMaterial({
      color: 0xd9b64e,
      metalness: 0.94,
      roughness: 0.2,
      clearcoat: 0.45,
      clearcoatRoughness: 0.2,
      emissive: 0x5d4311,
      emissiveIntensity: 0.22,
    });

    const marbleMat = new THREE.MeshStandardMaterial({
      color: 0xfffdf8,
      metalness: 0.02,
      roughness: 0.58,
    });

    const glowMat = new THREE.MeshBasicMaterial({
      color: 0xfff2bd,
      transparent: true,
      opacity: 0.72,
    });

    // Hero Cross + Grand Arch
    const cross = buildCompositeGoldenCross(goldMat, marbleMat, glowMat);
    cross.position.set(0, 0.9, -2.5);
    scene.add(cross);

    const arch = buildGoldenArch(goldMat, marbleMat);
    arch.position.set(0, 0.55, -5.2);
    scene.add(arch);

    // Marble heavenly platform disc grounded beneath cross
    const platform = new THREE.Mesh(new THREE.CylinderGeometry(5.8, 6.2, 0.45, 48), marbleMat);
    platform.position.set(0, -1.9, -3.5);
    scene.add(platform);
    const platformRim = new THREE.Mesh(new THREE.TorusGeometry(5.8, 0.06, 12, 72), goldMat);
    platformRim.rotation.x = Math.PI / 2;
    platformRim.position.set(0, -1.67, -3.5);
    scene.add(platformRim);

    // Distant second celestial cross ring for closing scroll chapter
    const closingCross = buildCompositeGoldenCross(goldMat, marbleMat, glowMat);
    closingCross.scale.setScalar(1.18);
    closingCross.position.set(0, 0.6, -24);
    scene.add(closingCross);

    // White Doves
    const doveWingMat = new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide, roughness: 0.72, emissive: 0xeef5fb, emissiveIntensity: 0.2 });
    const doveBodyMat = new THREE.MeshStandardMaterial({ color: 0xfffdf7, roughness: 0.68, emissive: 0xf4ecd9, emissiveIntensity: 0.16 });
    const doves: Array<{ group: THREE.Group; phase: number; radiusX: number; radiusZ: number; speed: number; baseY: number; baseZ: number }> = [];
    for (let i = 0; i < 6; i++) {
      const d = buildWhiteDove(doveWingMat, doveBodyMat);
      d.scale.setScalar(0.85 + (i % 3) * 0.22);
      scene.add(d);
      doves.push({
        group: d,
        phase: (i / 6) * Math.PI * 2,
        radiusX: 4.5 + (i % 3) * 1.9,
        radiusZ: 2.2 + (i % 2) * 1.5,
        speed: 0.24 + (i % 3) * 0.06,
        baseY: 1.5 + (i % 3) * 1.15,
        baseZ: i < 4 ? -3.0 : -19.0,
      });
    }

    // Instanced Floating Golden Particles
    const particleTex = createSoftParticleTexture();
    const particleCount = 160;
    const pGeo = new THREE.BufferGeometry();
    const pPos = new Float32Array(particleCount * 3);
    const pSpeed = new Float32Array(particleCount);
    for (let i = 0; i < particleCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 24;
      pPos[i * 3 + 1] = (Math.random() - 0.5) * 14;
      pPos[i * 3 + 2] = -Math.random() * 32 + 9;
      pSpeed[i] = 0.15 + Math.random() * 0.35;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = new THREE.PointsMaterial({
      size: 0.34,
      map: particleTex,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    // Instanced Falling White Flower Petals
    const petalCount = 75;
    const petalGeo = new THREE.PlaneGeometry(0.18, 0.24, 2, 2);
    const pAttr = petalGeo.attributes.position;
    for (let i = 0; i < pAttr.count; i++) {
      const px = pAttr.getX(i);
      const py = pAttr.getY(i);
      pAttr.setZ(i, Math.sin(px * 10) * 0.025 + Math.cos(py * 8) * 0.025);
    }
    petalGeo.computeVertexNormals();
    const petalMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.72,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.88,
    });
    const petalsMesh = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
    petalsMesh.frustumCulled = false;
    const petalData = Array.from({ length: petalCount }).map((_, i) => {
      _color.setHex(i % 5 === 0 ? 0xdcebf5 : 0xfffdf5);
      petalsMesh.setColorAt(i, _color);
      return {
        x: (Math.random() - 0.5) * 20,
        y: (Math.random() - 0.5) * 14 + 3,
        z: -Math.random() * 28 + 10,
        fall: 0.45 + Math.random() * 0.45,
        spin: (Math.random() - 0.5) * 2.2,
        phase: Math.random() * Math.PI * 2,
      };
    });
    if (petalsMesh.instanceColor) petalsMesh.instanceColor.needsUpdate = true;
    scene.add(petalsMesh);

    // Layered Cloud Planes
    const cloudTex = createCloudTexture();
    const clouds: THREE.Mesh[] = [];
    for (let i = 0; i < 10; i++) {
      const cm = new THREE.MeshBasicMaterial({
        map: cloudTex,
        transparent: true,
        opacity: 0.36 + (i % 3) * 0.1,
        depthWrite: false,
      });
      const c = new THREE.Mesh(new THREE.PlaneGeometry(11 + (i % 3) * 4, 5.2 + (i % 2) * 1.8), cm);
      c.position.set(
        (i % 2 === 0 ? -1 : 1) * (4.5 + (i % 3) * 3.1),
        -2.6 + (i % 4) * 1.4,
        -6 - i * 2.6
      );
      scene.add(c);
      clouds.push(c);
    }

    // Subtle pointer parallax
    const pointer = { x: 0, y: 0 };
    const onPointerMove = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', onResize);

    // Smooth camera choreography synchronized with scroll progress (0 -> 1)
    let smoothedScroll = scrollProgressRef.current;
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 6);
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function tick() {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.getElapsedTime();

      smoothedScroll = THREE.MathUtils.damp(smoothedScroll, scrollProgressRef.current, 4.2, dt);
      const s = smoothedScroll;

      // Camera flies smoothly through the heavenly garden arch toward the distant closing sanctuary cross
      const camZ = THREE.MathUtils.lerp(13.2, -13.5, s);
      const camY = 1.15 + Math.sin(s * Math.PI * 1.35) * 1.15 + pointer.y * 0.35;
      const camX = Math.sin(s * Math.PI * 2) * 1.45 + pointer.x * 0.55;
      _targetPos.set(camX, camY, camZ);
      camera.position.lerp(_targetPos, prefersReducedMotion ? 1 : 0.14);

      const lookZ = THREE.MathUtils.lerp(-2.5, -24.0, s);
      _targetLook.set(Math.sin(s * Math.PI) * 0.6, 0.75 + pointer.y * 0.2, lookZ);
      camera.lookAt(_targetLook);

      // Gentle cross breathing & scroll-driven halo spin
      [cross, closingCross].forEach((c, idx) => {
        c.rotation.y = Math.sin(t * 0.22 + idx) * 0.14 + s * Math.PI * 0.35;
        const rg = c.userData.rayGroup as THREE.Group | undefined;
        const h1 = c.userData.haloInner as THREE.Mesh | undefined;
        const h2 = c.userData.haloOuter as THREE.Mesh | undefined;
        if (rg && !prefersReducedMotion) rg.rotation.z = t * 0.08 * (idx === 0 ? 1 : -1) + s * Math.PI * 1.4;
        if (h1 && !prefersReducedMotion) h1.rotation.z = -t * 0.12 - s * Math.PI * 2.0;
        if (h2 && !prefersReducedMotion) h2.rotation.z = t * 0.07 + s * Math.PI * 2.6;
      });

      // Flying doves
      doves.forEach((d) => {
        const ang = t * d.speed + d.phase + (burstRef.current > 0 ? (1 - burstRef.current) * 1.4 : 0);
        const x = Math.cos(ang) * d.radiusX;
        const z = d.baseZ + Math.sin(ang) * d.radiusZ;
        const y = d.baseY + Math.sin(ang * 2) * 0.45 + burstRef.current * 1.2;
        d.group.position.set(x, y, z);
        const nx = Math.cos(ang + 0.08) * d.radiusX;
        const nz = d.baseZ + Math.sin(ang + 0.08) * d.radiusZ;
        d.group.lookAt(nx, y + 0.1, nz);
        const flap = Math.sin(t * 6.2 + d.phase * 3) * 0.52;
        (d.group.userData.leftWing as THREE.Group).rotation.z = flap;
        (d.group.userData.rightWing as THREE.Group).rotation.z = -flap;
      });

      // Golden particles drift gently upward
      const attr = pGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < particleCount; i++) {
        let py = attr.getY(i) + dt * pSpeed[i] * (1 + burstRef.current * 2.4);
        if (py > 8) py = -7;
        attr.setY(i, py);
      }
      attr.needsUpdate = true;

      // Burst decay
      if (burstRef.current > 0) {
        burstRef.current = Math.max(0, burstRef.current - dt * 0.45);
      }

      // Falling white flower petals
      for (let i = 0; i < petalCount; i++) {
        const pd = petalData[i];
        pd.y -= dt * pd.fall * (1 + burstRef.current * 2.2);
        if (pd.y < -5.5) {
          pd.y = 9.5;
        }
        const sway = Math.sin(t * 0.8 + pd.phase) * 0.65;
        _dummy.position.set(pd.x + sway, pd.y, pd.z);
        _dummy.rotation.set(t * pd.spin, t * pd.spin * 0.7, pd.phase + Math.sin(t + pd.phase) * 0.5);
        _dummy.scale.setScalar(1 + burstRef.current * 0.35);
        _dummy.updateMatrix();
        petalsMesh.setMatrixAt(i, _dummy.matrix);
      }
      petalsMesh.instanceMatrix.needsUpdate = true;

      // Subtle cloud drift
      clouds.forEach((c, idx) => {
        c.position.x += Math.sin(t * 0.08 + idx) * dt * 0.14;
      });

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (activeRef.current || true) {
      tick();
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      envTex.dispose();
      particleTex.dispose();
      cloudTex.dispose();
      pGeo.dispose();
      pMat.dispose();
      petalGeo.dispose();
      petalMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [scrollProgressRef]);

  return (
    <div
      ref={mountRef}
      className="pointer-events-none fixed inset-0 z-[1]"
      aria-hidden="true"
    />
  );
}
