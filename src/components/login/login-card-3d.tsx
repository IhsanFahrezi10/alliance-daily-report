"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

type Palette = {
  primary: number;
  accent: number;
  muted: number;
  ambientIntensity: number;
  keyIntensity: number;
  fillIntensity: number;
  coreOpacity: number;
  wireOpacity: number;
  ringOpacity: number;
  outerRingOpacity: number;
  dotOpacity: number;
};

const LIGHT_PALETTE: Palette = {
  primary: 0x1b4f8a,
  accent: 0x0284c7,
  muted: 0x64748b,
  ambientIntensity: 0.95,
  keyIntensity: 1.5,
  fillIntensity: 1.05,
  coreOpacity: 0.22,
  wireOpacity: 0.44,
  ringOpacity: 0.36,
  outerRingOpacity: 0.28,
  dotOpacity: 0.5,
};

const DARK_PALETTE: Palette = {
  primary: 0x60a5fa,
  accent: 0x38bdf8,
  muted: 0x94a3b8,
  ambientIntensity: 0.7,
  keyIntensity: 1.85,
  fillIntensity: 1.1,
  coreOpacity: 0.28,
  wireOpacity: 0.56,
  ringOpacity: 0.46,
  outerRingOpacity: 0.36,
  dotOpacity: 0.62,
};

function createDotTexture(): THREE.CanvasTexture {
  const size = 32;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      1,
      size / 2,
      size / 2,
      size / 2
    );
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.55, "rgba(255,255,255,0.65)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function isDarkModeActive(): boolean {
  const root = document.documentElement;
  return (
    root.classList.contains("dark") ||
    root.classList.contains("theme-midnight")
  );
}

export default function LoginCard3D() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.domElement.className = "block w-full h-full";
    container.appendChild(renderer.domElement);

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];

    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      materials.push(m);
      return m;
    };

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.set(0, 0, 6.4);

    const initialPalette = isDarkModeActive() ? DARK_PALETTE : LIGHT_PALETTE;

    // Lighting
    const ambientLight = new THREE.AmbientLight(
      0xffffff,
      initialPalette.ambientIntensity
    );
    const keyLight = new THREE.DirectionalLight(
      initialPalette.accent,
      initialPalette.keyIntensity
    );
    keyLight.position.set(4, 4, 5);
    const fillLight = new THREE.DirectionalLight(
      initialPalette.primary,
      initialPalette.fillIntensity
    );
    fillLight.position.set(-4, -3, 3);
    scene.add(ambientLight, keyLight, fillLight);

    // Hero Cluster (upper-right)
    const heroGroup = new THREE.Group();
    heroGroup.position.set(1.42, 1.55, -0.5);
    scene.add(heroGroup);

    const heroCoreGeo = trackGeo(new THREE.IcosahedronGeometry(0.92, 0));
    const heroCoreMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: initialPalette.accent,
        transparent: true,
        opacity: initialPalette.coreOpacity,
        roughness: 0.35,
        metalness: 0.2,
        flatShading: true,
      })
    );
    const heroCore = new THREE.Mesh(heroCoreGeo, heroCoreMat);
    heroGroup.add(heroCore);

    const heroWireSource = trackGeo(new THREE.IcosahedronGeometry(1.18, 0));
    const heroWireEdges = trackGeo(new THREE.EdgesGeometry(heroWireSource));
    const heroWireMat = trackMat(
      new THREE.LineBasicMaterial({
        color: initialPalette.primary,
        transparent: true,
        opacity: initialPalette.wireOpacity,
      })
    );
    const heroWire = new THREE.LineSegments(heroWireEdges, heroWireMat);
    heroGroup.add(heroWire);

    const ring1Geo = trackGeo(new THREE.TorusGeometry(1.52, 0.015, 10, 96));
    const ring1Mat = trackMat(
      new THREE.MeshBasicMaterial({
        color: initialPalette.accent,
        transparent: true,
        opacity: initialPalette.ringOpacity,
      })
    );
    const ring1 = new THREE.Mesh(ring1Geo, ring1Mat);
    ring1.rotation.set(Math.PI * 0.36, Math.PI * 0.14, 0);
    heroGroup.add(ring1);

    const ring2Geo = trackGeo(new THREE.TorusGeometry(1.86, 0.01, 8, 112));
    const ring2Mat = trackMat(
      new THREE.MeshBasicMaterial({
        color: initialPalette.muted,
        transparent: true,
        opacity: initialPalette.outerRingOpacity,
      })
    );
    const ring2 = new THREE.Mesh(ring2Geo, ring2Mat);
    ring2.rotation.set(-Math.PI * 0.28, Math.PI * 0.42, 0.3);
    heroGroup.add(ring2);

    // Secondary Cluster (lower-left)
    const secGroup = new THREE.Group();
    secGroup.position.set(-1.42, -1.62, -0.75);
    scene.add(secGroup);

    const secCoreGeo = trackGeo(new THREE.OctahedronGeometry(0.62, 0));
    const secCoreMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: initialPalette.primary,
        transparent: true,
        opacity: initialPalette.coreOpacity * 0.85,
        roughness: 0.4,
        metalness: 0.18,
        flatShading: true,
      })
    );
    const secCore = new THREE.Mesh(secCoreGeo, secCoreMat);
    secGroup.add(secCore);

    const secWireSource = trackGeo(new THREE.OctahedronGeometry(0.84, 0));
    const secWireEdges = trackGeo(new THREE.EdgesGeometry(secWireSource));
    const secWireMat = trackMat(
      new THREE.LineBasicMaterial({
        color: initialPalette.accent,
        transparent: true,
        opacity: initialPalette.wireOpacity * 0.92,
      })
    );
    const secWire = new THREE.LineSegments(secWireEdges, secWireMat);
    secGroup.add(secWire);

    const secRingGeo = trackGeo(new THREE.TorusGeometry(1.12, 0.011, 8, 72));
    const secRingMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: initialPalette.primary,
        transparent: true,
        opacity: initialPalette.outerRingOpacity,
      })
    );
    const secRing = new THREE.Mesh(secRingGeo, secRingMat);
    secRing.rotation.set(Math.PI * 0.4, -Math.PI * 0.2, 0);
    secGroup.add(secRing);

    // Floating wireframe cube nodes
    const cubeSource = trackGeo(new THREE.BoxGeometry(0.28, 0.28, 0.28));
    const cubeEdges = trackGeo(new THREE.EdgesGeometry(cubeSource));
    const cubeMat = trackMat(
      new THREE.LineBasicMaterial({
        color: initialPalette.accent,
        transparent: true,
        opacity: initialPalette.wireOpacity * 0.78,
      })
    );

    const cubeSpecs = [
      { pos: [-1.55, 1.38, -1.2], speed: 0.85, amp: 0.16, scale: 1.0, phase: 0.2 },
      { pos: [1.58, -1.35, -1.1], speed: 0.7, amp: 0.18, scale: 1.25, phase: 1.8 },
      { pos: [-0.95, 0.25, -1.8], speed: 0.6, amp: 0.14, scale: 0.72, phase: 3.1 },
      { pos: [1.15, -0.1, -1.7], speed: 0.78, amp: 0.15, scale: 0.68, phase: 4.5 },
    ];

    const cubes = cubeSpecs.map((spec) => {
      const mesh = new THREE.LineSegments(cubeEdges, cubeMat);
      mesh.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
      mesh.scale.setScalar(spec.scale);
      scene.add(mesh);
      return { mesh, ...spec };
    });

    // Subtle spatial node particles
    const dotCount = 52;
    const positions = new Float32Array(dotCount * 3);
    for (let i = 0; i < dotCount; i++) {
      // Spread nodes cleanly across the card volume
      const a = Math.sin(i * 12.9898) * 43758.5453;
      const b = Math.sin(i * 78.233) * 24634.6345;
      const c = Math.sin(i * 39.425) * 19283.4712;
      const rx = a - Math.floor(a);
      const ry = b - Math.floor(b);
      const rz = c - Math.floor(c);
      positions[i * 3] = (rx - 0.5) * 5.2;
      positions[i * 3 + 1] = (ry - 0.5) * 6.2;
      positions[i * 3 + 2] = -0.6 - rz * 2.6;
    }
    const pointsGeo = trackGeo(new THREE.BufferGeometry());
    pointsGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const dotTexture = createDotTexture();
    textures.push(dotTexture);
    const pointsMat = trackMat(
      new THREE.PointsMaterial({
        color: initialPalette.primary,
        map: dotTexture,
        size: 0.11,
        transparent: true,
        opacity: initialPalette.dotOpacity,
        depthWrite: false,
      })
    );
    const points = new THREE.Points(pointsGeo, pointsMat);
    scene.add(points);

    const applyPalette = (dark: boolean) => {
      const p = dark ? DARK_PALETTE : LIGHT_PALETTE;
      ambientLight.intensity = p.ambientIntensity;
      keyLight.color.setHex(p.accent);
      keyLight.intensity = p.keyIntensity;
      fillLight.color.setHex(p.primary);
      fillLight.intensity = p.fillIntensity;

      heroCoreMat.color.setHex(p.accent);
      heroCoreMat.opacity = p.coreOpacity;
      heroWireMat.color.setHex(p.primary);
      heroWireMat.opacity = p.wireOpacity;
      ring1Mat.color.setHex(p.accent);
      ring1Mat.opacity = p.ringOpacity;
      ring2Mat.color.setHex(p.muted);
      ring2Mat.opacity = p.outerRingOpacity;

      secCoreMat.color.setHex(p.primary);
      secCoreMat.opacity = p.coreOpacity * 0.85;
      secWireMat.color.setHex(p.accent);
      secWireMat.opacity = p.wireOpacity * 0.92;
      secRingMat.color.setHex(p.primary);
      secRingMat.opacity = p.outerRingOpacity;

      cubeMat.color.setHex(p.accent);
      cubeMat.opacity = p.wireOpacity * 0.78;
      pointsMat.color.setHex(p.primary);
      pointsMat.opacity = p.dotOpacity;
    };

    // Responsive sizing
    let baseHeroX = 1.42;
    let baseSecX = -1.42;
    let baseCamZ = 6.4;

    const updateSize = () => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w <= 0 || h <= 0) return;

      const aspect = w / h;
      camera.aspect = aspect;
      baseCamZ = aspect < 0.85 ? 6.95 : 6.4;
      baseHeroX = aspect < 0.82 ? 1.18 : 1.44;
      baseSecX = aspect < 0.82 ? -1.18 : -1.44;
      camera.position.z = baseCamZ;
      camera.updateProjectionMatrix();

      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
    };

    updateSize();
    const resizeObserver = new ResizeObserver(() => {
      updateSize();
      if (reducedMotion) {
        renderer.render(scene, camera);
      }
    });
    resizeObserver.observe(container);

    // Subtle pointer parallax
    const targetParallax = { x: 0, y: 0 };
    const currentParallax = { x: 0, y: 0 };

    const handlePointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      const ny = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
      targetParallax.x = Math.max(-1, Math.min(1, nx));
      targetParallax.y = Math.max(-1, Math.min(1, ny));
    };
    window.addEventListener("pointermove", handlePointerMove, { passive: true });

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let rafId = 0;
    let paused = document.hidden;
    const startTime = performance.now();

    const renderFrame = (now: number) => {
      const t = (now - startTime) * 0.001;

      currentParallax.x += (targetParallax.x - currentParallax.x) * 0.045;
      currentParallax.y += (targetParallax.y - currentParallax.y) * 0.045;

      // Camera smooth drift + pointer parallax
      camera.position.x = currentParallax.x * 0.34;
      camera.position.y = -currentParallax.y * 0.28;
      camera.position.z = baseCamZ;
      camera.lookAt(0, 0, -0.35);

      // Hero cluster continuous motion
      heroGroup.position.x = baseHeroX + Math.sin(t * 0.38) * 0.1;
      heroGroup.position.y = 1.56 + Math.cos(t * 0.45) * 0.12;
      heroCore.rotation.x = t * 0.24;
      heroCore.rotation.y = t * 0.32;
      heroWire.rotation.x = -t * 0.14;
      heroWire.rotation.y = t * 0.22;
      ring1.rotation.z = t * 0.28;
      ring2.rotation.x = -Math.PI * 0.28 + Math.sin(t * 0.25) * 0.18;
      ring2.rotation.z = -t * 0.18;

      // Secondary cluster continuous motion
      secGroup.position.x = baseSecX + Math.cos(t * 0.34) * 0.1;
      secGroup.position.y = -1.62 + Math.sin(t * 0.42) * 0.12;
      secCore.rotation.y = -t * 0.28;
      secCore.rotation.z = t * 0.2;
      secWire.rotation.x = t * 0.18;
      secWire.rotation.y = -t * 0.24;
      secRing.rotation.z = -t * 0.32;

      // Floating cube nodes
      for (const cube of cubes) {
        cube.mesh.position.y =
          cube.pos[1] + Math.sin(t * cube.speed + cube.phase) * cube.amp;
        cube.mesh.rotation.x = t * 0.26 * cube.speed + cube.phase;
        cube.mesh.rotation.y = t * 0.32 * cube.speed + cube.phase * 0.5;
      }

      // Gentle node cloud rotation
      points.rotation.z = t * 0.035;
      points.rotation.y = Math.sin(t * 0.15) * 0.1;

      renderer.render(scene, camera);
    };

    const tick = (now: number) => {
      if (paused) {
        rafId = 0;
        return;
      }
      renderFrame(now);
      rafId = window.requestAnimationFrame(tick);
    };

    const handleVisibilityChange = () => {
      paused = document.hidden;
      if (!paused && !reducedMotion && rafId === 0) {
        rafId = window.requestAnimationFrame(tick);
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    // Sync theme changes dynamically
    const mutationObserver = new MutationObserver(() => {
      applyPalette(isDarkModeActive());
      if (reducedMotion) {
        renderer.render(scene, camera);
      }
    });
    mutationObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    if (reducedMotion) {
      renderFrame(startTime + 2500);
    } else {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      mutationObserver.disconnect();
      window.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("visibilitychange", handleVisibilityChange);

      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      for (const tex of textures) tex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit] !m-0 bg-gradient-to-br from-[#e8f1fc]/92 via-[#f7faff]/86 to-[#dce9fa]/92 dark:from-[#0f172a]/92 dark:via-[#111827]/88 dark:to-[#0c1d36]/94"
    />
  );
}