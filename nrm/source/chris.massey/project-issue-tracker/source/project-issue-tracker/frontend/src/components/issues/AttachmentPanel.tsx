import { useRef, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Typography,
} from '@mui/material';
import { attachmentService } from '../../services/attachmentService';

interface AttachmentPanelProps {
  projectId: number;
  issueId: number;
  canUpload: boolean;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function AttachmentPanel({ projectId, issueId, canUpload }: AttachmentPanelProps) {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const { data: allAttachments = [], isLoading } = useQuery({
    queryKey: ['attachments', projectId, issueId],
    queryFn: () => attachmentService.list(projectId, issueId),
  });

  const attachments = allAttachments.filter((a) => !a.isResolutionAttachment);

  const uploadMutation = useMutation({
    mutationFn: (file: File) => attachmentService.upload(projectId, issueId, file, false),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['attachments', projectId, issueId] });
      setUploadError(null);
    },
    onError: (error: unknown) => {
      const axiosError = error as { response?: { data?: { type?: string } } };
      if (axiosError?.response?.data?.type?.includes('FileSizeExceeded')) {
        setUploadError('File exceeds size limit');
      } else {
        setUploadError('Failed to upload file. Please try again.');
      }
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    uploadMutation.mutate(file);
    e.target.value = '';
  };

  return (
    <Box>
      <Typography variant="subtitle1" fontWeight={600} mb={1}>
        Attachments
      </Typography>

      {isLoading && <CircularProgress size={20} />}

      {!isLoading && attachments.length === 0 && (
        <Typography variant="body2" color="text.secondary" mb={1}>
          No attachments yet.
        </Typography>
      )}

      {attachments.length > 0 && (
        <List dense disablePadding>
          {attachments.map((a) => (
            <ListItem
              key={a.id}
              disablePadding
              secondaryAction={
                <Button
                  size="small"
                  onClick={() =>
                    window.open(
                      attachmentService.downloadUrl(projectId, issueId, a.id),
                      '_blank',
                    )
                  }
                >
                  Download
                </Button>
              }
            >
              <ListItemIcon sx={{ minWidth: 32 }}>
                <span>{a.attachmentType === 'Email' ? '📧' : '📎'}</span>
              </ListItemIcon>
              <ListItemText
                primary={a.originalFilename}
                secondary={`${formatFileSize(a.fileSizeBytes)} · ${a.uploadedByUpn} · ${a.uploadedDate.slice(0, 10)}`}
              />
            </ListItem>
          ))}
        </List>
      )}

      {canUpload && (
        <Box mt={1}>
          {uploadError && (
            <Alert severity="error" sx={{ mb: 1 }}>
              {uploadError}
            </Alert>
          )}
          <input ref={fileInputRef} type="file" hidden onChange={handleFileChange} />
          <Button
            variant="outlined"
            size="small"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploadMutation.isPending}
            startIcon={uploadMutation.isPending ? <CircularProgress size={14} /> : undefined}
          >
            Attach File
          </Button>
        </Box>
      )}
    </Box>
  );
}
