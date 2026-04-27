import { useState } from 'react';
import Typography from '@mui/material/Typography';
import Link from '@mui/material/Link';
import Box from '@mui/material/Box';

interface DescriptionCellProps {
  description: string;
  maxLength?: number;
}

export default function DescriptionCell({
  description,
  maxLength = 200,
}: DescriptionCellProps) {
  const [expanded, setExpanded] = useState(false);
  const needsTruncation = description.length > maxLength;

  const displayText =
    needsTruncation && !expanded
      ? `${description.slice(0, maxLength)}…`
      : description;

  return (
    <Box>
      <Typography
        variant="body2"
        sx={{
          transition: 'max-height 0.3s ease',
          overflow: 'hidden',
        }}
      >
        {displayText}
      </Typography>
      {needsTruncation && (
        <Link
          component="button"
          variant="body2"
          onClick={() => setExpanded((prev) => !prev)}
          sx={{ cursor: 'pointer', mt: 0.5 }}
        >
          {expanded ? 'Show less' : 'Show more'}
        </Link>
      )}
    </Box>
  );
}
