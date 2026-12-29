import React from 'react';

export type OrganicPatternVariant = 'hero' | 'drift' | 'steam' | 'ambient';

interface OrganicPatternProps {
  variant?: OrganicPatternVariant;
  className?: string;
  flipX?: boolean;
  flipY?: boolean;
}

/**
 * الگوی خطوط ارگانیک انتزاعی اختصاصی کافه دورهمی
 * با شفافیت تقویت‌شده و ظریف در هر دو حالت روز (بژ/قهوه‌ای روشن) و شب (مس گرم/زیتونی محو).
 */
export function OrganicPattern({
  variant = 'ambient',
  className = '',
  flipX = false,
  flipY = false,
}: OrganicPatternProps) {
  const transformStyle: React.CSSProperties = {
    ...(flipX || flipY
      ? { transform: `scale(${flipX ? -1 : 1}, ${flipY ? -1 : 1})` }
      : {}),
    opacity: 'var(--pattern-opacity-scale)',
    transition: 'opacity 280ms cubic-bezier(0.16, 1, 0.3, 1)',
  };

  if (variant === 'hero') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 760"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        style={transformStyle}
        className={`no-print pointer-events-none select-none overflow-visible ${className}`}
      >
        <g strokeLinecap="round" fill="none">
          <path
            d="M-120 140C140 60 320 260 610 190C890 120 1030 -40 1320 80C1420 120 1510 190 1580 150"
            stroke="var(--pattern-stroke-1)"
            strokeWidth="1.5"
            strokeOpacity="0.24"
          />
          <path
            d="M-100 185C165 110 350 315 645 240C915 170 1070 25 1355 135C1450 170 1525 235 1590 205"
            stroke="var(--pattern-stroke-2)"
            strokeWidth="1.15"
            strokeOpacity="0.19"
          />
          <path
            d="M-80 235C195 165 385 370 685 292C955 222 1105 90 1390 195"
            stroke="var(--pattern-stroke-3)"
            strokeWidth="0.95"
            strokeOpacity="0.15"
            className="hidden sm:block"
          />
          <path
            d="M-90 610C180 510 390 730 700 620C980 520 1190 690 1540 540"
            stroke="var(--pattern-stroke-1)"
            strokeWidth="1.4"
            strokeOpacity="0.22"
          />
          <path
            d="M-70 660C205 565 425 770 735 668C1015 575 1220 735 1560 595"
            stroke="var(--pattern-stroke-2)"
            strokeWidth="1.05"
            strokeOpacity="0.17"
            className="hidden sm:block"
          />
          <path
            d="M1140 -60C1060 90 1110 260 1255 320C1380 370 1495 310 1560 220"
            stroke="var(--pattern-stroke-3)"
            strokeWidth="1.2"
            strokeOpacity="0.2"
            className="hidden md:block"
          />
        </g>
      </svg>
    );
  }

  if (variant === 'drift') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 540"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        style={transformStyle}
        className={`no-print pointer-events-none select-none overflow-visible ${className}`}
      >
        <g strokeLinecap="round" fill="none">
          <path
            d="M-80 310C130 180 360 390 590 255C800 130 980 40 1290 150"
            stroke="var(--pattern-stroke-1)"
            strokeWidth="1.3"
            strokeOpacity="0.21"
          />
          <path
            d="M-60 345C155 215 390 420 620 290C835 168 1015 80 1310 190"
            stroke="var(--pattern-stroke-2)"
            strokeWidth="1"
            strokeOpacity="0.16"
          />
          <path
            d="M-50 382C180 255 415 452 650 328C865 214 1045 130 1320 232"
            stroke="var(--pattern-stroke-3)"
            strokeWidth="0.85"
            strokeOpacity="0.13"
            className="hidden sm:block"
          />
          <path
            d="M210 -40C170 110 290 215 440 205C590 195 675 75 795 -30"
            stroke="var(--pattern-stroke-2)"
            strokeWidth="1.05"
            strokeOpacity="0.17"
            className="hidden md:block"
          />
        </g>
      </svg>
    );
  }

  if (variant === 'steam') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 900 700"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        style={transformStyle}
        className={`no-print pointer-events-none select-none overflow-visible ${className}`}
      >
        <g strokeLinecap="round" fill="none">
          <path
            d="M150 720C105 585 265 510 235 370C205 235 75 180 140 40C165 -10 215 -35 245 -50"
            stroke="var(--pattern-stroke-1)"
            strokeWidth="1.35"
            strokeOpacity="0.22"
          />
          <path
            d="M210 730C165 595 320 520 295 385C270 250 145 190 205 55C230 5 280 -25 320 -45"
            stroke="var(--pattern-stroke-2)"
            strokeWidth="1.05"
            strokeOpacity="0.17"
          />
          <path
            d="M275 735C235 605 380 535 355 400C332 272 220 215 270 80"
            stroke="var(--pattern-stroke-3)"
            strokeWidth="0.9"
            strokeOpacity="0.14"
            className="hidden sm:block"
          />
          <path
            d="M620 710C685 570 570 430 705 290C805 185 880 135 940 75"
            stroke="var(--pattern-stroke-1)"
            strokeWidth="1.2"
            strokeOpacity="0.18"
            className="hidden md:block"
          />
          <path
            d="M680 725C740 595 630 460 760 325C850 230 915 180 965 130"
            stroke="var(--pattern-stroke-2)"
            strokeWidth="0.95"
            strokeOpacity="0.14"
            className="hidden md:block"
          />
        </g>
      </svg>
    );
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 900"
      fill="none"
      preserveAspectRatio="xMidYMid slice"
      style={transformStyle}
      className={`no-print pointer-events-none select-none ${className}`}
    >
      <g strokeLinecap="round" fill="none">
        <path
          d="M-120 120C140 240 290 60 540 165C790 270 960 40 1270 155C1380 195 1470 230 1560 190"
          stroke="var(--pattern-stroke-1)"
          strokeWidth="1.25"
          strokeOpacity="0.18"
        />
        <path
          d="M-100 168C165 288 320 108 570 212C820 315 995 88 1305 200"
          stroke="var(--pattern-stroke-2)"
          strokeWidth="0.95"
          strokeOpacity="0.14"
          className="hidden sm:block"
        />
        <path
          d="M-90 730C185 600 410 815 695 680C960 555 1170 760 1520 620"
          stroke="var(--pattern-stroke-1)"
          strokeWidth="1.3"
          strokeOpacity="0.18"
        />
        <path
          d="M-70 785C210 655 440 860 725 732C990 612 1200 805 1540 675"
          stroke="var(--pattern-stroke-3)"
          strokeWidth="0.95"
          strokeOpacity="0.14"
          className="hidden sm:block"
        />
      </g>
    </svg>
  );
}
