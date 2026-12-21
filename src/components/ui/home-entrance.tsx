"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";

type CardEntrance = { x: "-50%" | "50%" } | { y: "-50%" };

export function HomeEntrance({ order, ready, from, children }: {
  order: number;
  ready: boolean;
  from?: CardEntrance;
  children: ReactNode;
}) {
  const initial = from ? { ...from, opacity: 0 } : { x: order % 2 === 0 ? -12 : 12, opacity: 0.78 };
  const visible = from ? ("y" in from ? { y: "0%", opacity: 1 } : { x: "0%", opacity: 1 }) : { x: 0, opacity: 1 };
  return (
    <motion.div className="home-entrance grid min-w-0" data-home-order={order}
      initial={initial}
      animate={ready ? visible : undefined}
      transition={{ duration: 1.2, delay: order * 0.18, ease: [0.2, 0.65, 0.3, 1] }}>
      {children}
    </motion.div>
  );
}
