"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

/** The static brand-gradient surface for reduced-motion and sub-700px
 * visitors — styled by .hero-gradient-fallback in globals.css, echoing
 * .gradient-text. Rendering this instead of the dynamic component is what
 * keeps the three.js bundle from ever being requested. */
const HeroFallback = () => (
  <div className="hero-gradient-fallback hero-fade-in absolute inset-0" aria-hidden="true" />
);

// App Router only allows ssr:false from a client component — this file is the
// client boundary. The import closure fires only when <HeroScene /> renders,
// so a gated visitor never triggers the chunk download.
const HeroScene = dynamic(() => import("./hero-scene"), {
  ssr: false,
  loading: () => <HeroFallback />,
});

/** True until we know on the client that the scene is allowed. Evaluates the
 * two gates — prefers-reduced-motion and viewport width — before the dynamic
 * import can run, and keeps tracking them live. */
const useSceneAllowed = (): boolean => {
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const evaluate = () =>
      setAllowed(!motionQuery.matches && window.innerWidth >= 700);
    evaluate();
    motionQuery.addEventListener("change", evaluate);
    window.addEventListener("resize", evaluate);
    return () => {
      motionQuery.removeEventListener("change", evaluate);
      window.removeEventListener("resize", evaluate);
    };
  }, []);

  return allowed;
};

const HeroCanvasWrapper = () => {
  const sceneAllowed = useSceneAllowed();

  return (
    <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
      {sceneAllowed ? <HeroScene /> : <HeroFallback />}
    </div>
  );
};

export default HeroCanvasWrapper;
