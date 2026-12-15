"use client";

import { useEffect } from "react";
import { useScroll, useSpring, motion } from "framer-motion";

export default function FramerHighlights() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.2 });

  useEffect(() => {
    // no-op; component exists to mount framer scroll hooks on the landing page
  }, []);

  return (
    <motion.div
      aria-hidden="true"
      style={{
        scaleX,
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        height: 2,
        transformOrigin: "0%",
        background: "linear-gradient(90deg, #d6f0c2, #8fd17a 45%, #f2d28a)",
        zIndex: 80,
        pointerEvents: "none",
      }}
    />
  );
}
