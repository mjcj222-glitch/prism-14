import { useEffect, useState, type ReactNode } from 'react';

interface ViewportMetrics {
  scale: number;
  width: number;
  height: number;
}

const MIN_DESIGN_WIDTH = 1180;
const MIN_DESIGN_HEIGHT = 690;

function computeMetrics(): ViewportMetrics {
  if (typeof window === 'undefined') {
    return { scale: 1, width: 1280, height: 720 };
  }
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const scale = Math.min(1, vw / MIN_DESIGN_WIDTH, vh / MIN_DESIGN_HEIGHT);
  if (scale >= 0.995) {
    return { scale: 1, width: vw, height: vh };
  }
  return {
    scale,
    width: Math.ceil(vw / scale),
    height: Math.ceil(vh / scale),
  };
}

export function MobileViewportScaler({ children }: { readonly children: ReactNode }) {
  const [metrics, setMetrics] = useState<ViewportMetrics>(computeMetrics);

  useEffect(() => {
    const onResize = () => setMetrics(computeMetrics());
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, []);

  if (metrics.scale === 1) {
    return <>{children}</>;
  }

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#070912]">
      <div
        style={{
          width: `${metrics.width}px`,
          height: `${metrics.height}px`,
          transform: `scale(${metrics.scale})`,
          transformOrigin: 'top left',
        }}
      >
        {children}
      </div>
    </div>
  );
}
