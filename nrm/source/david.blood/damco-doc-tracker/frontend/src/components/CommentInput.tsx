import { useState } from 'react';
import { Box, TextField, Button } from '@mui/material';

interface CommentInputProps {
  onSubmit: (body: string) => void;
  disabled?: boolean;
}

export default function CommentInput({ onSubmit, disabled }: CommentInputProps) {
  const [body, setBody] = useState('');

  const handlePost = () => {
    const trimmed = body.trim();
    if (!trimmed) return;
    onSubmit(trimmed);
    setBody('');
  };

  return (
    <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
      <TextField
        fullWidth
        multiline
        minRows={2}
        maxRows={4}
        placeholder="Add a comment…"
        aria-label="Add a comment"
        value={body}
        onChange={(e) => setBody(e.target.value)}
        slotProps={{ htmlInput: { maxLength: 2000 } }}
        disabled={disabled}
        size="small"
      />
      <Button
        variant="contained"
        onClick={handlePost}
        disabled={disabled || !body.trim()}
        sx={{ mt: 0.5, whiteSpace: 'nowrap' }}
      >
        Post
      </Button>
    </Box>
  );
}
