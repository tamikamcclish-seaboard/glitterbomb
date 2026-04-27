import React from 'react';

interface SeaboardLogoProps {
  height?: number;
  white?: boolean;
}

/**
 * Seaboard Foods brand logo mark.
 * Rendered as inline SVG for crisp display at any size.
 */
const SeaboardLogo: React.FC<SeaboardLogoProps> = ({ height = 40, white = false }) => {
  const textColor = white ? '#FFFFFF' : '#02519B';
  const accentColor = '#F0682E';

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 260 50"
      height={height}
      aria-label="Seaboard Foods logo"
      role="img"
    >
      {/* Icon mark — stylized barn/grain */}
      <g>
        {/* Barn/silo shape */}
        <path
          d="M4 42 L16 8 L28 42 Z"
          fill={textColor}
          opacity="0.9"
        />
        <path
          d="M10 42 L16 18 L22 42 Z"
          fill={white ? 'rgba(255,255,255,0.3)' : '#F7FAFF'}
        />
        <rect x="32" y="16" width="6" height="26" rx="1" fill={textColor} opacity="0.7" />
        <rect x="40" y="22" width="6" height="20" rx="1" fill={accentColor} opacity="0.85" />
        <rect x="48" y="12" width="6" height="30" rx="1" fill={textColor} opacity="0.8" />
      </g>

      {/* "SEABOARD" wordmark */}
      <text
        x="62"
        y="28"
        fontFamily="Lato, Helvetica Neue, Arial, sans-serif"
        fontSize="22"
        fontWeight="900"
        letterSpacing="0.05em"
        fill={textColor}
      >
        SEABOARD
      </text>

      {/* "FOODS" wordmark */}
      <text
        x="62"
        y="44"
        fontFamily="Lato, Helvetica Neue, Arial, sans-serif"
        fontSize="14"
        fontWeight="700"
        letterSpacing="0.18em"
        fill={accentColor}
      >
        FOODS
      </text>

      {/* Accent underline */}
      <line
        x1="62"
        y1="48"
        x2="120"
        y2="48"
        stroke={accentColor}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
};

export default React.memo(SeaboardLogo);
