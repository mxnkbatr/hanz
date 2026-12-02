import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";
import { pageTransition, ease } from "../lib/motion";
import { useInRouteStack } from "../lib/routeStack";

const pageReduce = {
  initial: { opacity: 0 },
  animate: {
    opacity: 1,
    transition: { duration: 0.14, ease },
  },
  exit: {
    opacity: 0,
    transition: { duration: 0.12, ease },
  },
};

export function PageShell({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const inStack = useInRouteStack();
  const t = reduce ? pageReduce : pageTransition;
  // Inside the phone route stack the layer itself slides; no second animation here.
  if (inStack) return <div className={`page ${className}`}>{children}</div>;
  return (
    <motion.div
      className={`page ${className}`}
      initial={t.initial}
      animate={t.animate}
      exit={t.exit}
      layout={false}
    >
      {children}
    </motion.div>
  );
}

export function Reveal({
  children,
  delay = 0,
  className = "",
  y = 10,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  y?: number;
}) {
  const reduce = useReducedMotion();
  // Phones (iOS-style route stack): content is just there, like a native list.
  if (useInRouteStack()) return <div className={`reveal-block ${className}`}>{children}</div>;
  return (
    <motion.div
      className={`reveal-block ${className}`}
      initial={reduce ? false : { opacity: 0, y: Math.min(y, 8) }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12, margin: "0px 0px 80px 0px" }}
      transition={{
        delay: reduce ? 0 : Math.min(delay, 0.06),
        duration: 0.16,
        ease,
      }}
    >
      {children}
    </motion.div>
  );
}

export function Stagger({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={className}>{children}</div>;
}

export function StaggerItem({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const reduce = useReducedMotion();
  if (useInRouteStack()) return <div className={`stagger-item ${className}`}>{children}</div>;
  return (
    <motion.div
      className={`stagger-item ${className}`}
      initial={reduce ? false : { opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12, margin: "0px 0px 80px 0px" }}
      transition={{ duration: 0.2, ease }}
    >
      {children}
    </motion.div>
  );
}
