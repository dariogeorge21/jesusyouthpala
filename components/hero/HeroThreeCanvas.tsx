"use client";

import { useEffect, useRef, type RefObject } from "react";
import * as THREE from "three";
import { useMotionPrefs } from "@/lib/motion/useMotionPrefs";

interface HeroThreeCanvasProps {
  frameRef: RefObject<HTMLDivElement | null>;
  onParallaxMove?: (
    nx: number,
    ny: number,
    clientX: number,
    clientY: number
  ) => void;
  scrollProgressRef?: RefObject<number>;
}

const VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision highp float;

  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uResolution;
  uniform vec2 uMouse;
  uniform float uScroll;

  // Smooth 2D value noise + FBM for organic silk-like gradient flow
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 1.92;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = vUv;
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 p = (uv - 0.5) * vec2(aspect, 1.0);

    // Subtle cursor & scroll drift
    p += uMouse * 0.08;
    float t = uTime * 0.14 + uScroll * 0.65;

    // Domain-warped organic flow
    vec2 q = vec2(
      fbm(p * 1.15 + vec2(t * 0.6, t * 0.35)),
      fbm(p * 1.15 + vec2(-t * 0.4, t * 0.55) + 4.2)
    );
    float flow = fbm(p * 1.35 + q * 1.65 + vec2(t * 0.25, -t * 0.2));

    // Hero daylight editorial palette
    vec3 ivoryBase   = vec3(0.988, 0.984, 0.976); // #FCFBF9
    vec3 warmOff     = vec3(0.969, 0.953, 0.933); // #F7F3EE
    vec3 warmSand    = vec3(0.929, 0.890, 0.847); // #EDE3D8
    vec3 lavender    = vec3(0.902, 0.878, 0.941); // #E6E0F0
    vec3 softAmber   = vec3(0.945, 0.898, 0.843); // #F1E5D7

    // Radial daylight glow anchored softly near upper-left & soft lavender edge
    float topLeftGlow = smoothstep(1.35, 0.05, length(p - vec2(-0.32 * aspect, 0.28)));
    float bottomRightMist = smoothstep(1.25, 0.05, length(p - vec2(0.38 * aspect, -0.32)));

    vec3 col = mix(warmOff, warmSand, smoothstep(0.24, 0.78, flow));
    col = mix(col, lavender, bottomRightMist * (0.42 + 0.38 * q.x));
    col = mix(col, softAmber, smoothstep(0.45, 0.88, q.y) * 0.45);
    col = mix(col, ivoryBase, topLeftGlow * 0.68);

    // Subtle film grain to prevent gradient banding
    float grain = (hash(uv * uResolution.xy + fract(uTime)) - 0.5) * 0.012;
    col += grain;

    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }
`;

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
        antialias: false,
        powerPreference: "low-power",
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(w, h, false);

      const scene = new THREE.Scene();
      const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

      const uniforms = {
        uTime: { value: 0 },
        uResolution: { value: new THREE.Vector2(w, h) },
        uMouse: { value: new THREE.Vector2(0, 0) },
        uScroll: { value: 0 },
      };

      const geometry = new THREE.PlaneGeometry(2, 2);
      const material = new THREE.ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        uniforms,
        depthWrite: false,
        depthTest: false,
      });

      const quad = new THREE.Mesh(geometry, material);
      scene.add(quad);

      let targetMouseX = 0;
      let targetMouseY = 0;

      const handleMouseMove = (e: MouseEvent) => {
        if (prefersReducedMotion || isTouchDevice) return;
        const nx = e.clientX / window.innerWidth - 0.5;
        const ny = e.clientY / window.innerHeight - 0.5;
        targetMouseX = nx;
        targetMouseY = -ny;
        onParallaxMove?.(nx, ny, e.clientX, e.clientY);
      };

      const handleResize = () => {
        if (!renderer || !frame) return;
        const nw = frame.clientWidth || window.innerWidth;
        const nh = frame.clientHeight || window.innerHeight;
        renderer.setSize(nw, nh, false);
        uniforms.uResolution.value.set(nw, nh);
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

      const animate = () => {
        animationFrameId = 0;
        if (!renderer || isOffscreen) return;

        uniforms.uScroll.value = scrollProgressRef?.current ?? 0;

        if (!prefersReducedMotion) {
          uniforms.uTime.value = clock.getElapsedTime();
          uniforms.uMouse.value.x +=
            (targetMouseX - uniforms.uMouse.value.x) * 0.04;
          uniforms.uMouse.value.y +=
            (targetMouseY - uniforms.uMouse.value.y) * 0.04;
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
        geometry.dispose();
        material.dispose();
        renderer?.dispose();
      };
    } catch {
      // Fallback CSS wash remains visible if WebGL is unavailable
    }
  }, [
    frameRef,
    onParallaxMove,
    prefersReducedMotion,
    isTouchDevice,
    scrollProgressRef,
  ]);

  return (
    <>
      {/* Fallback luminous editorial wash for mobile / reduced motion / SSR */}
      <div
        className="pointer-events-none absolute inset-0 z-0"
        aria-hidden="true"
        style={{
          background:
            "radial-gradient(ellipse 85% 75% at 18% 15%, #FCFBF9 0%, #F7F3EE 48%, rgba(230, 224, 240, 0.58) 100%)",
        }}
      />

      {/* Full-bleed WebGL Shader Gradient on md+ */}
      <canvas
        ref={canvasRef}
        className="hidden md:block pointer-events-none absolute inset-0 z-[1] w-full h-full"
        aria-hidden="true"
      />
    </>
  );
}
