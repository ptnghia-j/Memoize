"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import { useTheme } from "next-themes";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

// Brand hexes from globals.css (.gradient-text) — the codebase keeps brand
// colors as hand-written CSS, not Tailwind tokens, so the scene mirrors them.
const LIGHT_PALETTE = ["#3b82f6", "#06b6d4", "#10b981"];
const DARK_PALETTE = ["#60a5fa", "#22d3ee", "#34d399"];
const LIGHT_BG = "#f8fafc";
const DARK_BG = "#0f0f14";

const CARD_COUNT = 14;
const FIELD_WIDTH = 11;
const FIELD_HEIGHT = 6;
const FIELD_DEPTH = 4;

/** Shared, mutable pointer state in NDC (-1..1), updated from a window-level
 * listener: the canvas layer is pointer-events-none, so it never receives
 * pointer events itself. */
const pointer = { x: 0, y: 0 };

/** Deterministic layout so the field is identical on every mount. */
function seededLayout() {
  let seed = 42;
  const next = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  return Array.from({ length: CARD_COUNT }, () => ({
    x: (next() - 0.5) * FIELD_WIDTH,
    y: (next() - 0.5) * FIELD_HEIGHT,
    z: (next() - 0.5) * FIELD_DEPTH,
    rotation: next() * Math.PI * 2,
    driftSpeed: 0.15 + next() * 0.25,
    driftAxis: next() < 0.5 ? 0 : 1,
    colorIndex: Math.floor(next() * 3),
    scale: 0.85 + next() * 0.5,
  }));
}

type CardProps = {
  layout: (ReturnType<typeof seededLayout>)[number];
  color: string;
};

/** One flashcard: an outer group tilts toward the cursor when it is near,
 * an inner group carries the card's own slow drift. */
function Flashcard({ layout, color }: CardProps) {
  const tiltRef = useRef<THREE.Group>(null);
  const driftRef = useRef<THREE.Group>(null);
  const worldPos = useMemo(() => new THREE.Vector3(), []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;

    if (driftRef.current) {
      // Slow, independent rotation — each card drifts on its own axis/speed.
      if (layout.driftAxis === 0) {
        driftRef.current.rotation.x = layout.rotation + t * layout.driftSpeed;
        driftRef.current.rotation.y = layout.rotation * 0.7;
      } else {
        driftRef.current.rotation.x = layout.rotation * 0.7;
        driftRef.current.rotation.y = layout.rotation + t * layout.driftSpeed;
      }
      driftRef.current.position.y =
        layout.y + Math.sin(t * 0.5 + layout.rotation) * 0.25;
    }

    if (tiltRef.current) {
      // Hover tilt without canvas pointer events: project the card into NDC
      // and tilt toward the cursor with strength decaying over distance.
      tiltRef.current.getWorldPosition(worldPos);
      worldPos.project(state.camera);
      const dx = pointer.x - worldPos.x;
      const dy = pointer.y - worldPos.y;
      const proximity = Math.max(0, 1 - Math.hypot(dx, dy) / 0.9);
      const ease = proximity * proximity;
      tiltRef.current.rotation.x = dy * ease * 0.5;
      tiltRef.current.rotation.y = dx * ease * 0.5;
    }
  });

  return (
    <group ref={tiltRef} position={[layout.x, layout.y, layout.z]} scale={layout.scale}>
      <group ref={driftRef}>
        <RoundedBox args={[1.4, 0.9, 0.04]} radius={0.08} smoothness={4}>
          <meshStandardMaterial color={color} roughness={0.35} metalness={0.1} />
        </RoundedBox>
      </group>
    </group>
  );
}

/** The whole field parallaxes a few degrees toward the pointer. */
function CardField({ palette }: { palette: string[] }) {
  const fieldRef = useRef<THREE.Group>(null);
  const layouts = useMemo(() => seededLayout(), []);

  useFrame(() => {
    if (!fieldRef.current) return;
    fieldRef.current.rotation.y += (pointer.x * 0.06 - fieldRef.current.rotation.y) * 0.05;
    fieldRef.current.rotation.x += (pointer.y * 0.06 - fieldRef.current.rotation.x) * 0.05;
  });

  return (
    <group ref={fieldRef}>
      {layouts.map((layout, i) => (
        <Flashcard key={i} layout={layout} color={palette[layout.colorIndex]} />
      ))}
    </group>
  );
}

const HeroScene = () => {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const palette = isDark ? DARK_PALETTE : LIGHT_PALETTE;

  useEffect(() => {
    const onPointerMove = (event: PointerEvent) => {
      pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.y = -((event.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", onPointerMove);
    return () => window.removeEventListener("pointermove", onPointerMove);
  }, []);

  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ position: [0, 0, 8], fov: 50 }}
      gl={{ antialias: true, alpha: true }}
      style={{ pointerEvents: "none" }}
    >
      <fog attach="fog" args={[isDark ? DARK_BG : LIGHT_BG, 8, 16]} />
      <ambientLight intensity={isDark ? 0.7 : 0.9} />
      <directionalLight position={[4, 6, 6]} intensity={isDark ? 1.1 : 1.4} />
      <CardField palette={palette} />
    </Canvas>
  );
};

export default HeroScene;
