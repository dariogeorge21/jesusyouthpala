"use client";

import { useEffect, useRef, type RefObject } from "react";
import * as THREE from "three";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";

interface HeroThreeCanvasProps {
  frameRef: RefObject<HTMLDivElement | null>;
  onParallaxMove?: (nx: number, ny: number, clientX: number, clientY: number) => void;
  scrollProgressRef?: RefObject<number>;
}

export function HeroThreeCanvas({
  frameRef,
  onParallaxMove,
  scrollProgressRef,
}: HeroThreeCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { prefersReducedMotion, isTouchDevice } = useMotionPrefs();

  useEffect(() => {
    const canvas = canvasRef.current;
    const frame = frameRef.current;
    if (!canvas || !frame) return;

    // Disable Three.js below md (768px); static SVG layer renders instead
    if (window.innerWidth < 768) {
      return;
    }

    let renderer: THREE.WebGLRenderer | null = null;
    let animationFrameId = 0;
    let isOffscreen = false;

    try {
      const w = frame.clientWidth || window.innerWidth;
      const h = frame.clientHeight || window.innerHeight;

      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(w, h, false);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.04;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(35, w / h, 0.1, 100);
      camera.position.set(0, 0, 14);

      const ambientLight = new THREE.AmbientLight(0xfbf8f4, 1.18);
      scene.add(ambientLight);

      const hemiLight = new THREE.HemisphereLight(0xffffff, 0xd2c3b7, 0.88);
      hemiLight.position.set(-5, 8, 6);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(0xffffff, 1.02);
      keyLight.position.set(-10, 10, 9);
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0xe6e0f0, 0.72);
      rimLight.position.set(8, -4, 5);
      scene.add(rimLight);

      const createSeamlessWave = (
        width: number,
        height: number,
        colorHex: number,
        emissiveHex: number,
        waveAmp: number,
        waveFreq: number,
        phase: number
      ) => {
        const geo = new THREE.PlaneGeometry(width, height, 80, 80);
        const pos = geo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i);
          const y = pos.getY(i);
          const z =
            Math.sin(x * waveFreq + phase) * waveAmp +
            Math.cos(y * (waveFreq * 0.75) + phase * 0.6) * (waveAmp * 0.9) +
            Math.sin((x + y) * 0.22) * (waveAmp * 0.45);
          pos.setZ(i, z);
        }
        geo.computeVertexNormals();
        const mat = new THREE.MeshStandardMaterial({
          color: colorHex,
          emissive: emissiveHex,
          emissiveIntensity: 0.18,
          roughness: 0.92,
          metalness: 0.0,
          side: THREE.DoubleSide,
        });
        return new THREE.Mesh(geo, mat);
      };

      const backWave = createSeamlessWave(
        34,
        22,
        0xf7f3ee,
        0xf7f3ee,
        1.1,
        0.32,
        0.5
      );
      backWave.position.set(0, 0, -4.6);
      scene.add(backWave);

      const centerGeo = new THREE.TorusKnotGeometry(2.9, 1.02, 160, 48, 2, 3);
      const centerMat = new THREE.MeshStandardMaterial({
        color: 0xdfd8ec,
        emissive: 0xe6e0f0,
        emissiveIntensity: 0.14,
        roughness: 0.9,
        metalness: 0.02,
      });
      const centerSculpture = new THREE.Mesh(centerGeo, centerMat);
      centerSculpture.position.set(0.0, 0.35, -3.2);
      centerSculpture.scale.set(1.2, 0.85, 0.5);
      centerSculpture.rotation.set(0.35, -0.4, 0.2);
      scene.add(centerSculpture);

      const rightGeo = new THREE.TorusGeometry(3.8, 0.95, 48, 120);
      const rightMat = new THREE.MeshStandardMaterial({
        color: 0xdcdad7,
        emissive: 0xe5e4e2,
        emissiveIntensity: 0.14,
        roughness: 0.94,
        metalness: 0.0,
      });
      const rightArc = new THREE.Mesh(rightGeo, rightMat);
      rightArc.position.set(7.4, -1.4, -2.9);
      rightArc.rotation.set(0.7, -0.5, 0.1);
      scene.add(rightArc);

      let targetX = 0;
      let targetY = 0;

      const handleMouseMove = (e: MouseEvent) => {
        if (prefersReducedMotion || isTouchDevice) return;
        const nx = e.clientX / window.innerWidth - 0.5;
        const ny = e.clientY / window.innerHeight - 0.5;
        // 1-2% opposite shift for the 3D form
        targetX = nx * -0.42;
        targetY = ny * 0.28;
        onParallaxMove?.(nx, ny, e.clientX, e.clientY);
      };

      const handleResize = () => {
        if (!renderer || !frame) return;
        const nw = frame.clientWidth || window.innerWidth;
        const nh = frame.clientHeight || window.innerHeight;
        camera.aspect = nw / nh;
        camera.updateProjectionMatrix();
        renderer.setSize(nw, nh, false);
      };

      const observer = new IntersectionObserver(
        (entries) => {
          isOffscreen = !entries[0]?.isIntersecting;
          if (!isOffscreen && !prefersReducedMotion && !animationFrameId) {
            animationFrameId = requestAnimationFrame(animate);
          }
        },
        { threshold: 0.01 }
      );
      observer.observe(frame);

      window.addEventListener("mousemove", handleMouseMove, { passive: true });
      window.addEventListener("resize", handleResize);

      const clock = new THREE.Clock();
      const maxScrollRad = (8 * Math.PI) / 180; // max 8 deg rotation on scroll

      const animate = () => {
        animationFrameId = 0;
        if (!renderer || isOffscreen) return;

        const scrollP = scrollProgressRef?.current ?? 0;
        const scrollScale = 1 - scrollP * 0.06; // scale down 6%
        const scrollRotY = scrollP * maxScrollRad;

        if (!prefersReducedMotion) {
          const t = clock.getElapsedTime();
          camera.position.x += (targetX - camera.position.x) * 0.04;
          camera.position.y += (targetY - camera.position.y) * 0.04;
          camera.lookAt(0, 0, 0);
          centerSculpture.rotation.z = 0.2 + Math.sin(t * 0.18) * 0.03;
          centerSculpture.rotation.y = -0.4 + scrollRotY;
          centerSculpture.scale.set(
            1.2 * scrollScale,
            0.85 * scrollScale,
            0.5 * scrollScale
          );
          rightArc.rotation.y = -0.5 + Math.cos(t * 0.15) * 0.025 + scrollRotY * 0.6;
          animationFrameId = requestAnimationFrame(animate);
        }
        renderer.render(scene, camera);
      };
      animate();

      return () => {
        observer.disconnect();
        window.removeEventListener("mousemove", handleMouseMove);
        window.removeEventListener("resize", handleResize);
        if (animationFrameId) cancelAnimationFrame(animationFrameId);
        backWave.geometry.dispose();
        (backWave.material as THREE.Material).dispose();
        centerGeo.dispose();
        centerMat.dispose();
        rightGeo.dispose();
        rightMat.dispose();
        renderer?.dispose();
      };
    } catch {
      // Fallback SVG layer remains visible if WebGL is unavailable
    }
  }, [frameRef, onParallaxMove, prefersReducedMotion, isTouchDevice, scrollProgressRef]);

  return (
    <>
      {/* LAYER 0: Luminous base & SVG sculptural clay/ceramic forms */}
      <div
        className="pointer-events-none absolute inset-0 z-0"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 1408 868"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full object-cover"
        >
          <defs>
            <radialGradient id="daylightWash" cx="15%" cy="10%" r="88%">
              <stop offset="0%" stopColor="#FCFBF9" />
              <stop offset="52%" stopColor="#F7F3EE" />
              <stop offset="100%" stopColor="#E6E0F0" stopOpacity="0.58" />
            </radialGradient>
            <linearGradient
              id="ribbonCenter"
              x1="18%"
              y1="0%"
              x2="88%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#F1EEF6" />
              <stop offset="44%" stopColor="#DFD8EC" />
              <stop offset="78%" stopColor="#DCDAD7" />
              <stop offset="100%" stopColor="#CFC2B8" />
            </linearGradient>
            <linearGradient id="foldShadow" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#6F4E37" stopOpacity="0.0" />
              <stop offset="58%" stopColor="#6F4E37" stopOpacity="0.11" />
              <stop offset="100%" stopColor="#6F4E37" stopOpacity="0.19" />
            </linearGradient>
            <filter
              id="softClayBlur"
              x="-15%"
              y="-15%"
              width="130%"
              height="130%"
            >
              <feGaussianBlur stdDeviation="24" />
            </filter>
          </defs>
          <rect width="1408" height="868" fill="url(#daylightWash)" />
          <path
            d="M470 -40 C 610 110, 820 135, 895 320 C 965 500, 740 660, 560 800 C 440 660, 410 420, 510 215 C 555 115, 505 20, 470 -40 Z"
            fill="url(#ribbonCenter)"
            filter="url(#softClayBlur)"
          />
          <path
            d="M620 190 C 725 290, 755 445, 670 570 C 760 480, 800 325, 705 200 Z"
            fill="url(#foldShadow)"
            filter="url(#softClayBlur)"
          />
        </svg>
      </div>

      {/* LAYER 1: Real-time Three.js 3D sculptural scene */}
      <canvas
        ref={canvasRef}
        id="three-scene"
        className="pointer-events-none absolute inset-0 z-10 w-full h-full"
        aria-hidden="true"
      />
    </>
  );
}
