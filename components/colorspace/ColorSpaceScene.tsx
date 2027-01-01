'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { buildColorGrid } from '@/lib/colorspace/colorGrid';

// ---- Settings: fixed low-res grid ----
const GRID_SIZE = 10; // 10 x 10 x 10 = 1,000 dots
const SPACING = 1;
const DOT_RADIUS = 0.18;
const MAX_PIXEL_RATIO = 1.5; // keeps older phones comfortable

// Neutral mid-gray on purpose, NOT a theme token: color perception depends on
// its surroundings, so the backdrop must not change with light/dark mode.
// Keep in sync with `.colorspace-page` in app/styles/colorspace.css.
const NEUTRAL_GRAY = 0x808080;

export default function ColorSpaceScene() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
    } catch {
      // No WebGL available: CSS shows a message when this attribute is set.
      container.dataset.webglFailed = 'true';
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(NEUTRAL_GRAY);

    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 200);
    camera.position.set(12, 8, 12);

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;

    // One InstancedMesh = one draw call for every dot.
    // Only the points a screen can actually show (the sRGB gamut) come back.
    const points = buildColorGrid(GRID_SIZE, SPACING);
    const geometry = new THREE.IcosahedronGeometry(DOT_RADIUS, 1);
    // Unlit on purpose: shading would change the color at each coordinate.
    // The material stays white so each dot's own color passes through as is.
    const material = new THREE.MeshBasicMaterial();
    const dots = new THREE.InstancedMesh(geometry, material, points.length);

    const matrix = new THREE.Matrix4();
    const color = new THREE.Color();
    points.forEach((p, i) => {
      matrix.setPosition(p.x, p.y, p.z);
      dots.setMatrixAt(i, matrix);
      // SRGBColorSpace tells three these are display values, so its linear ->
      // sRGB output step hands the exact same color back on screen.
      color.setRGB(p.srgb.r, p.srgb.g, p.srgb.b, THREE.SRGBColorSpace);
      dots.setColorAt(i, color);
    });
    dots.instanceMatrix.needsUpdate = true;
    if (dots.instanceColor) dots.instanceColor.needsUpdate = true;
    scene.add(dots);

    const resize = () => {
      const { clientWidth: width, clientHeight: height } = container;
      if (width === 0 || height === 0) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    resize();

    renderer.setAnimationLoop(() => {
      controls.update();
      renderer.render(scene, camera);
    });

    return () => {
      renderer.setAnimationLoop(null);
      observer.disconnect();
      controls.dispose();
      dots.dispose();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div ref={containerRef} className="colorspace-page">
      <canvas ref={canvasRef} className="colorspace-canvas" />
      <Link href="/" className="btn btn--link mobile-nav-link colorspace-home">
        Home
      </Link>
      <p className="colorspace-hint">Drag to orbit · pinch or scroll to zoom</p>
    </div>
  );
}
