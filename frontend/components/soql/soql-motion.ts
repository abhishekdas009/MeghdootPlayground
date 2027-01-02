import { EASE_120HZ } from "@/lib/motion";

export const cardContainerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.045,
      delayChildren: 0,
    },
  },
  exit: {
    opacity: 0,
    y: -8,
    transition: {
      duration: 0.12,
      ease: EASE_120HZ,
    },
  },
};

export const cardItemVariants = {
  hidden: {
    opacity: 0,
    y: 12,
    scale: 0.985,
  },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      type: "spring" as const,
      stiffness: 440,
      damping: 32,
      mass: 0.7,
    },
  },
};

export const step1CardVariants = {
  hidden: {
    opacity: 0,
    y: 10,
    scale: 0.99,
  },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      type: "spring" as const,
      stiffness: 440,
      damping: 32,
      mass: 0.7,
    },
  },
  exit: {
    opacity: 0,
    y: -8,
    scale: 0.99,
    transition: {
      duration: 0.12,
      ease: EASE_120HZ,
    },
  },
};
