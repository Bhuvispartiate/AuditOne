export const POP_JUMP_SPRING = {
  type: 'spring' as const,
  stiffness: 287,
  damping: 18.2,
  mass: 0.78,
};

export function getPopJumpTransition(delay = 0) {
  return {
    ...POP_JUMP_SPRING,
    delay: delay * 1.21,
  };
}
