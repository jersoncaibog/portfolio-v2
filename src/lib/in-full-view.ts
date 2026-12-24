const BLUR = 96; // px at the bottom of the screen that the blur makes hard to read

// Reports when all of an element is on screen, above the bottom blur, and when it no longer is. One
// taller than the screen only has to fill it. Returns a function that stops watching.
export function watchFullView(el: Element, onChange: (inFullView: boolean) => void) {
  const observer = new IntersectionObserver(
    (entries) => {
      const { intersectionRatio, intersectionRect, rootBounds } = entries[entries.length - 1];
      onChange(intersectionRatio > 0.99 || (!!rootBounds && intersectionRect.height > rootBounds.height * 0.95));
    },
    { rootMargin: `0px 0px -${BLUR}px 0px`, threshold: Array.from({ length: 101 }, (_, i) => i / 100) },
  );
  observer.observe(el);
  return () => observer.disconnect();
}
