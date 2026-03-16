import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import "./GridMotion.css";

interface GridMotionProps {
  items?: React.ReactNode[];
  gradientColor?: string;
}

export default function GridMotion({
  items = [],
  gradientColor = "rgba(10,10,11,0.85)",
}: GridMotionProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const rowsRef = useRef<(HTMLDivElement | null)[]>([]);
  const mouseXRef = useRef(0.5);
  const driftRef = useRef(0); // continuous drift position (-1 … 1)
  const driftDirRef = useRef(1); // +1 or -1
  const DRIFT_SPEED = 0.002; // units per frame (~60fps → full swing ~5s)

  const totalItems = 28;
  const rows = 4;
  const itemsPerRow = Math.ceil(totalItems / rows);
  const paddedItems = Array.from(
    { length: totalItems },
    (_, i) => items[i] ?? null
  );

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      // Map mouse to -1…1 and sync drift so there's no jump on next idle frame
      const norm = (e.clientX / window.innerWidth - 0.5) * 2; // -1…1
      mouseXRef.current = norm;
      driftRef.current = norm;
    };
    window.addEventListener("mousemove", handleMouseMove);

    const ticker = gsap.ticker.add(() => {
      // Advance autonomous drift
      driftRef.current += DRIFT_SPEED * driftDirRef.current;
      if (driftRef.current > 1) {
        driftRef.current = 1;
        driftDirRef.current = -1;
      }
      if (driftRef.current < -1) {
        driftRef.current = -1;
        driftDirRef.current = 1;
      }

      // Blend: mouse overrides drift when cursor is active (mouseXRef stays in sync via mousemove)
      // Use drift as the base — mousemove keeps driftRef in sync so they're always the same value
      const x = driftRef.current; // -1…1

      rowsRef.current.forEach((row, i) => {
        if (!row) return;
        const dir = i % 2 === 0 ? 1 : -1;
        const offset = x * dir * 60;
        gsap.to(row, {
          x: offset,
          duration: 1.2,
          ease: "power2.out",
          overwrite: "auto",
        });
      });
    });

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      gsap.ticker.remove(ticker);
    };
  }, []);

  return (
    <div className="grid-motion-wrapper">
      <div
        ref={gridRef}
        className="grid-motion-container"
        style={{ paddingBlock: "1rem" }}
      >
        {Array.from({ length: rows }, (_, rowIdx) => (
          <div
            key={rowIdx}
            className="grid-motion-row"
            ref={(el) => {
              rowsRef.current[rowIdx] = el;
            }}
            style={{
              transform: `translateX(${rowIdx % 2 === 0 ? "-40px" : "40px"})`,
            }}
          >
            {Array.from({ length: itemsPerRow + 2 }, (_, colIdx) => {
              const itemIdx = (rowIdx * itemsPerRow + colIdx) % totalItems;
              return (
                <div key={colIdx} className="grid-motion-item">
                  {paddedItems[itemIdx]}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {/* Radial fade vignette */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(ellipse 80% 70% at 50% 50%, transparent 30%, ${gradientColor} 80%)`,
          pointerEvents: "none",
        }}
      />
    </div>
  );
}
