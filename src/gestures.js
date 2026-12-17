import { useRef } from "react";
export function useSwipe(left, right) {
  const node = useRef(null);
  const start = (e) => {
    node.current = e.touches[0];
  };
  return {
    onTouchStart: start,
    onTouchEnd: (e) => {
      if (!node.current) return;
      const x = e.changedTouches[0].clientX - node.current.clientX,
        y = e.changedTouches[0].clientY - node.current.clientY;
      node.current = null;
      if (Math.abs(x) > 55 && Math.abs(x) > Math.abs(y) * 1.7)
        (x < 0 ? left : right)?.();
    },
  };
}
