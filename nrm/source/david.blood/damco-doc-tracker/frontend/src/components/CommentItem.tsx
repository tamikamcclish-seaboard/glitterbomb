import { Box, Typography, Avatar } from '@mui/material';
import { format } from 'date-fns';
import type { CommentEntry } from '../types/document';

interface CommentItemProps {
  comment: CommentEntry;
}

export default function CommentItem({ comment }: CommentItemProps) {
  const initials = comment.authorName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <Box sx={{ display: 'flex', gap: 1.5, py: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
      <Avatar sx={{ width: 32, height: 32, fontSize: 13, bgcolor: 'primary.main' }}>
        {initials}
      </Avatar>
      <Box sx={{ flex: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1 }}>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {comment.authorName}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {format(new Date(comment.createdAt), 'MMM d, yyyy h:mm a')}
          </Typography>
        </Box>
        <Typography variant="body2" sx={{ mt: 0.5, whiteSpace: 'pre-wrap' }}>
          {comment.body}
        </Typography>
      </Box>
    </Box>
  );
}
