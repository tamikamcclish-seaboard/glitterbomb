import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  Box,
  Button,
  CircularProgress,
  Divider,
  TextField,
  Typography,
} from '@mui/material';
import dayjs from 'dayjs';
import { issueService, type IssueComment } from '../../services/issueService';

interface CommentThreadProps {
  projectId: number;
  issueId: number;
  comments: IssueComment[];
  canComment: boolean;
}

export default function CommentThread({
  projectId,
  issueId,
  comments,
  canComment,
}: CommentThreadProps) {
  const queryClient = useQueryClient();
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    const trimmed = body.trim();
    if (!trimmed) return;
    setSubmitting(true);
    setError(null);
    try {
      await issueService.addComment(projectId, issueId, trimmed);
      setBody('');
      await queryClient.invalidateQueries({ queryKey: ['comments', issueId] });
    } catch {
      setError('Failed to add comment. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box>
      <Typography variant="subtitle1" fontWeight={600} mb={1}>
        Comments ({comments.length})
      </Typography>

      {comments.length === 0 && (
        <Typography variant="body2" color="text.secondary" mb={2}>
          No comments yet.
        </Typography>
      )}

      {comments.map((c, idx) => (
        <Box key={c.id}>
          {idx > 0 && <Divider sx={{ my: 1.5 }} />}
          <Box display="flex" alignItems="baseline" gap={1} mb={0.5}>
            <Typography variant="body2" fontWeight={600}>
              {c.authorDisplayName ?? c.authorUpn}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {dayjs(c.createdDate).format('MMM D, YYYY h:mm A')}
            </Typography>
          </Box>
          <Box
            sx={{ fontSize: 14 }}
            // Content sourced from our own API — sanitised server-side
            dangerouslySetInnerHTML={{ __html: c.body }}
          />
        </Box>
      ))}

      {canComment && (
        <Box mt={2}>
          <Divider sx={{ mb: 2 }} />
          <TextField
            label="Add a comment"
            multiline
            minRows={3}
            fullWidth
            value={body}
            onChange={e => setBody(e.target.value)}
            disabled={submitting}
          />
          {error && (
            <Typography variant="caption" color="error" mt={0.5} display="block">
              {error}
            </Typography>
          )}
          <Box display="flex" justifyContent="flex-end" mt={1}>
            <Button
              variant="contained"
              onClick={handleSubmit}
              disabled={submitting || !body.trim()}
              startIcon={submitting ? <CircularProgress size={16} /> : undefined}
            >
              Add Comment
            </Button>
          </Box>
        </Box>
      )}
    </Box>
  );
}
