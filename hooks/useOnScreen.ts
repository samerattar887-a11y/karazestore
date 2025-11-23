
import { useState, useEffect, RefObject } from 'react';

function useOnScreen(ref: RefObject<HTMLElement>): boolean {
  const [isIntersecting, setIntersecting] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        // Update our state when observer callback fires
        setIntersecting(entry.isIntersecting);
      },
      {
        // Optional: define a root margin to load content slightly before it enters the viewport
        rootMargin: '100px',
      }
    );

    const currentRef = ref.current;
    if (currentRef) {
      observer.observe(currentRef);
    }

    return () => {
      if (currentRef) {
        observer.unobserve(currentRef);
      }
    };
  }, [ref]); // FIX: Added dependency array to prevent effect from running on every render.

  return isIntersecting;
}

export default useOnScreen;