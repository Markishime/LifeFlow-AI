"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";

export function MotionReveal({
  children,
  delay = 0,
  y = 24,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.75, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function MotionHover({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div className={className} whileHover={{ y: -4, scale: 1.01 }} whileTap={{ scale: 0.985 }} transition={{ duration: 0.25 }}>
      {children}
    </motion.div>
  );
}
