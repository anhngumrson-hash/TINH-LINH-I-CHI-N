import React, { useEffect, useRef, useState } from 'react';

interface RollingNumberProps {
  value: number;
  durationMs?: number;
  className?: string;
  formatLocale?: boolean;
}

/**
 * Hiển thị số điểm chạy tăng/giảm mượt mà trong 600ms (Rolling Number Counter)
 * kèm hiệu ứng nảy kích thước (scale 1.25 -> 1.0) mỗi khi điểm thay đổi.
 */
export const RollingNumber: React.FC<RollingNumberProps> = ({
  value,
  durationMs = 600,
  className = '',
  formatLocale = true,
}) => {
  const [displayValue, setDisplayValue] = useState<number>(value);
  const [popKey, setPopKey] = useState<number>(0);
  const currentRef = useRef<number>(value);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const startValue = currentRef.current;
    if (startValue === value) return;

    setPopKey((k) => k + 1);
    const startTime = performance.now();
    const diff = value - startValue;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      // easeOutCubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = Math.round(startValue + diff * eased);
      currentRef.current = next;
      setDisplayValue(next);

      if (progress < 1) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        currentRef.current = value;
        setDisplayValue(value);
        rafRef.current = null;
      }
    };

    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
    }
    rafRef.current = window.requestAnimationFrame(tick);

    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [durationMs, value]);

  return (
    <span
      key={popKey}
      className={`inline-block tabular-nums ${popKey > 0 ? 'animate-score-roll-pop' : ''} ${className}`}
    >
      {formatLocale ? displayValue.toLocaleString('vi-VN') : displayValue}
    </span>
  );
};
