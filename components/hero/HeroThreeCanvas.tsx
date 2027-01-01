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
  uniform float uScroll;
  uniform float uTime;

  void main() {
    vUv = uv;
    vec3 pos = position;

    // Silk/fabric-like scroll deformation: subtle center lift & diagonal drape
    float centerArch = sin(uv.x * 3.14159265);
    float silkRipple = sin(uv.x * 4.5 + uv.y * 3.0 + uTime * 0.45) * 0.015;
    pos.y += uScroll * (0.045 * centerArch + silkRipple);
    pos.x += uScroll * sin(uv.y * 3.14159265) * 0.012;

    gl_Position = vec4(pos.xy, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision highp float;

  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uResolution;
  uniform vec2 uMouse;
  uniform float uScroll;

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
      p = rot * p * 1.9;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = vUv;
    float aspect = uResolution.x / max(uResolution.y, 1.0);

    // Progressive silk UV stretch as user scrolls toward the next section
    float silkStretch = uScroll * 0.14 * sin(uv.x * 3.14159265);
    vec2 silkUv = vec2(uv.x, clamp(uv.y + silkStretch, 0.0, 1.0));

    vec2 p = (silkUv - 0.5) * vec2(aspect, 1.0);
    p += uMouse * 0.065;

    float t = uTime * 0.11 + uScroll * 0.55;

    // Domain-warped organic atmospheric diffusion
    vec2 q = vec2(
      fbm(p * 1.15 + vec2(t * 0.55, t * 0.3)),
      fbm(p * 1.15 + vec2(-t * 0.38, t * 0.5) + 3.7)
    );
    float flow = fbm(p * 1.45 + q * 1.7 + vec2(t * 0.22, -t * 0.18));

    // Silk fold highlights responding to scroll pull
    float silkFold = sin((silkUv.x * 3.4 - silkUv.y * 2.2) + q.x * 2.6 + uScroll * 2.2);
    float foldHighlight = smoothstep(0.2, 0.95, silkFold) * (0.12 + uScroll * 0.14);

    // Warm Ivory / Pale Yellow / Muted Gold / Warm Brown editorial palette
    vec3 ivoryLight  = vec3(0.992, 0.988, 0.976); // #FCFBF9
    vec3 warmIvory   = vec3(0.969, 0.953, 0.933); // #F7F3EE
    vec3 paleYellow  = vec3(0.961, 0.922, 0.824); // #F5EBD2
    vec3 mutedGold   = vec3(0.886, 0.788, 0.608); // #E2C99B
    vec3 warmBrown   = vec3(0.710, 0.569, 0.451); // #B59173

    // Cinematic diffused daylight & layered paper depth
    float topLeftSun = smoothstep(1.35, 0.05, length(p - vec2(-0.34 * aspect, 0.30)));
    float lowerRightDepth = smoothstep(1.30, 0.10, length(p - vec2(0.36 * aspect, -0.34)));

    vec3 col = mix(warmIvory, paleYellow, smoothstep(0.22, 0.78, flow));
    col = mix(col, mutedGold, smoothstep(0.38, 0.88, q.x) * 0.36);
    col = mix(col, warmBrown, lowerRightDepth * (0.14 + 0.16 * q.y));
    col = mix(col, ivoryLight, topLeftSun * 0.62 + foldHighlight);

    // Soft diffused edge vignette for tactile paper depth
    float edgeDist = length((uv - 0.5) * vec2(1.15, 1.05));
    float vignette = smoothstep(0.45, 0.92, edgeDist);
    col = mix(col, vec3(0.898, 0.847, 0.788), vignette * 0.18);

    // Seamless blend into #F7F3EE at the bottom edge as hero transitions
    float bottomFade = smoothstep(0.18, 0.0, uv.y);
    col = mix(col, warmIvory, bottomFade * (0.45 + 0.55 * uScroll));

    // Delicate paper grain
    float grain = (hash(uv * uResolution.xy + fract(uTime)) - 0.5) * 0.011;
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

      const geometry = new THREE.PlaneGeometry(2, 2, 32, 32);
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
      let smoothedScroll = scrollProgressRef?.current ?? 0;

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

        const targetScroll = scrollProgressRef?.current ?? 0;
        smoothedScroll += (targetScroll - smoothedScroll) * 0.08;
        uniforms.uScroll.value = smoothedScroll;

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
      {/* Layer 0: Fallback luminous brown/gold/ivory wash for mobile / reduced motion / SSR */}
      <div
        className="pointer-events-none absolute inset-0 z-0"
        aria-hidden="true"
        style={{
          background:
            "radial-gradient(ellipse 85% 75% at 18% 15%, #FCFBF9 0%, #F7F3EE 45%, rgba(236, 217, 184, 0.52) 76%, rgba(181, 145, 115, 0.24) 100%)",
        }}
      />

      {/* Layer 1: Full-bleed WebGL Brown/Gold/Ivory Silk Shader on md+ */}
      <canvas
        ref={canvasRef}
        className="hidden md:block pointer-events-none absolute inset-0 z-[1] w-full h-full"
        aria-hidden="true"
      />

      {/* Layer 2: Soft ambient paper-depth lighting & diffused upper-left highlight */}
      <div
        className="pointer-events-none absolute inset-0 z-[2]"
        aria-hidden="true"
        style={{
          background:
            "radial-gradient(circle 68% at 22% 18%, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0) 65%), linear-gradient(180deg, rgba(112,75,53,0.03) 0%, rgba(247,243,238,0) 28%, rgba(247,243,238,0.85) 100%)",
        }}
      />
    </>
  );
}
