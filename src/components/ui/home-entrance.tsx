"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";

export function HomeEntrance({ order, ready, children }: { order: number; ready: boolean; children: ReactNode }) {
  return (
    <motion.div className="home-entrance grid min-w-0" data-home-order={order}
      initial={{ x: order % 2 === 0 ? -12 : 12, opacity: 0.78 }}
      animate={ready ? { x: 0, opacity: 1 } : undefined}
      transition={{ duration: 1.2, delay: order * 0.18, ease: [0.2, 0.65, 0.3, 1] }}>
      {children}
    </motion.div>
  );
}
