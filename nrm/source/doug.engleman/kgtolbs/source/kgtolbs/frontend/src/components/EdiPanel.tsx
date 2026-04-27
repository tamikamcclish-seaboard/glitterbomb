// src/components/EdiPanel.tsx
// Dark monospace panel for displaying EDI X12 segment output.
// Syntax highlights segment IDs, LB values, and KG values.

import { Box } from '@mui/material';

interface Props {
  segments: string[];
}

function highlightSegment(seg: string): React.ReactNode {
  const parts = seg.split('*');
  const segId = parts[0];
  const rest = parts.slice(1);

  const restHighlighted = rest.map((part, i) => {
    // Look ahead: check if the NEXT part is LB or KG
    const next = rest[i + 1];
    if (next === 'LB') {
      return <span key={i} style={{ color: '#a8ffb8' }}>{part}</span>;
    }
    if (next === 'KG') {
      return <span key={i} style={{ color: '#ffd166' }}>{part}</span>;
    }
    return <span key={i}>{part}</span>;
  });

  return (
    <>
      <span style={{ color: '#7ec8f9', fontWeight: 'bold' }}>{segId}</span>
      {restHighlighted.flatMap((el, i) => i < restHighlighted.length - 1 ? [el, '*'] : [el])}
    </>
  );
}

export default function EdiPanel({ segments }: Props) {
  return (
    <Box
      component="pre"
      sx={{
        background: '#1a1d2e',
        borderRadius: 2,
        p: 2,
        fontFamily: "'Courier New', monospace",
        fontSize: '12px',
        lineHeight: 1.7,
        color: '#a8ffb8',
        overflowX: 'auto',
        maxHeight: 320,
        overflowY: 'auto',
        border: '1px solid #2d3147',
        m: 0,
        '&::-webkit-scrollbar': { width: '6px', height: '6px' },
        '&::-webkit-scrollbar-track': { background: '#2d3147', borderRadius: '3px' },
        '&::-webkit-scrollbar-thumb': { background: '#555a7a', borderRadius: '3px' },
      }}
    >
      {segments.length === 0 ? (
        <span style={{ color: '#555a7a' }}>// No order items. Create an order first.</span>
      ) : (
        segments.map((seg, i) => (
          <div key={i}>{highlightSegment(seg)}</div>
        ))
      )}
    </Box>
  );
}
