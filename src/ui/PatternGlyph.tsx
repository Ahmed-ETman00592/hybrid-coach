import type { DayType } from '../domain/types';

export function PatternGlyph({
  kind,
  className = 'w-5 h-5',
}: {
  kind: DayType | 'core' | 'brand';
  className?: string;
}) {
  if (kind === 'brand') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={className}
        aria-hidden="true"
      >
        <line
          x1="5"
          y1="19"
          x2="5"
          y2="6"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <line
          x1="19"
          y1="19"
          x2="19"
          y2="6"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <line
          x1="3"
          y1="6"
          x2="21"
          y2="6"
          stroke="#e59326"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <line
          x1="8"
          y1="12"
          x2="16"
          y2="12"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeOpacity="0.65"
        />
      </svg>
    );
  }

  if (kind === 'upper_a' || kind === 'upper_b') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={className}
        aria-hidden="true"
      >
        <path
          d="M5 10l7-5 7 5M7 15h10M9 19h6"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (kind === 'lower_a' || kind === 'lower_b') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={className}
        aria-hidden="true"
      >
        <path
          d="M7 5v6l3 3v5M17 5v6l-3 3v5"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="5"
        y="5"
        width="14"
        height="14"
        rx="3"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <line
        x1="9"
        y1="12"
        x2="15"
        y2="12"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
