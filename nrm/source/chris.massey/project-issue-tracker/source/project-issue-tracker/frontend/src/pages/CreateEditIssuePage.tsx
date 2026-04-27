import { useEffect, useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useForm, Controller } from 'react-hook-form';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import axios from 'axios';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  FormControl,
  FormHelperText,
  Grid,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { projectService } from '../services/projectService';
import { issueService, type CreateIssueRequest, type UpdateIssueRequest } from '../services/issueService';
import ADUserSearch from '../components/shared/ADUserSearch';

const STATUS_OPTIONS = ['Open', 'InProgress', 'Resolved', 'Closed'] as const;
const SEVERITY_OPTIONS = ['Critical', 'High', 'Medium', 'Low'] as const;
const PRIORITY_OPTIONS = ['P1', 'P2', 'P3', 'P4'] as const;
const CATEGORY_OPTIONS = ['Bug', 'Task', 'Risk', 'Question'] as const;

interface FormValues {
  title: string;
  description: string;
  status: string;
  severity: string;
  priority: string;
  category: string;
  assigneeUpn: string;
  milestoneId: string;
  resolutionNotes: string;
}

export default function CreateEditIssuePage() {
  const { code, num } = useParams<{ code: string; num: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnTo = searchParams.get('returnTo');
  const isEdit = !!num;
  const issueNumber = isEdit ? parseInt(num!, 10) : 0;

  const [rowVersion, setRowVersion] = useState<string>('');
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    defaultValues: {
      title: '',
      description: '',
      status: 'Open',
      severity: 'Medium',
      priority: 'P3',
      category: 'Task',
      assigneeUpn: '',
      milestoneId: '',
      resolutionNotes: '',
    },
  });

  const { data: project, isLoading: projectLoading, error: projectError } = useQuery({
    queryKey: ['project', code],
    queryFn: () => projectService.getProjectByCode(code!),
    enabled: !!code,
  });

  const { data: issue, isLoading: issueLoading, error: issueError } = useQuery({
    queryKey: ['issue', project?.id, issueNumber],
    queryFn: () => issueService.getIssueByNumber(project!.id, issueNumber),
    enabled: !!project?.id && isEdit,
  });

  const editor = useEditor({
    extensions: [StarterKit],
    content: '',
    editable: true,
    onUpdate: ({ editor: e }) => {
      setValue('description', e.getHTML());
    },
  });

  // Pre-populate form in edit mode once issue data arrives
  useEffect(() => {
    if (!issue || !isEdit) return;

    setValue('title', issue.title);
    setValue('status', issue.status);
    setValue('severity', issue.severity);
    setValue('priority', issue.priority);
    setValue('category', issue.category);
    setValue('assigneeUpn', issue.assigneeUpn ?? '');
    setValue('milestoneId', issue.milestoneId?.toString() ?? '');
    setValue('resolutionNotes', issue.resolutionNotes ?? '');
    setRowVersion(issue.rowVersion);

    if (editor) {
      editor.commands.setContent(issue.description ?? '');
    }
  }, [issue, isEdit, editor, setValue]);

  const isLoading = projectLoading || (isEdit && issueLoading);
  const loadError = projectError ?? (isEdit ? issueError : null);

  const onSubmit = async (values: FormValues) => {
    if (!project) return;
    setSubmitError(null);

    try {
      if (isEdit && issue) {
        const req: UpdateIssueRequest = {
          title: values.title,
          description: values.description || undefined,
          status: values.status,
          severity: values.severity,
          priority: values.priority,
          category: values.category,
          assigneeUpn: values.assigneeUpn || undefined,
          milestoneId: values.milestoneId ? parseInt(values.milestoneId, 10) : undefined,
          resolutionNotes: values.resolutionNotes || undefined,
          rowVersion,
        };
        await issueService.updateIssue(project.id, issue.id, req);
        navigate(`/projects/${code}/issues/number/${num}`);
      } else {
        const req: CreateIssueRequest = {
          title: values.title,
          description: values.description || undefined,
          severity: values.severity,
          priority: values.priority,
          category: values.category,
          assigneeUpn: values.assigneeUpn || undefined,
          milestoneId: values.milestoneId ? parseInt(values.milestoneId, 10) : undefined,
        };
        await issueService.createIssue(project.id, req);
        navigate(returnTo === 'project' ? '/project/' + code : '/projects/' + code + '/issues');
      }
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const status = err.response?.status;
        if (status === 409) {
          setSubmitError('This issue was modified by someone else. Please reload and try again.');
        } else if (status === 400) {
          const data = err.response?.data;
          const message =
            typeof data === 'string'
              ? data
              : data?.message ?? data?.title ?? 'Invalid request.';
          setSubmitError(message);
        } else {
          setSubmitError('An unexpected error occurred. Please try again.');
        }
      } else {
        setSubmitError('An unexpected error occurred. Please try again.');
      }
    }
  };

  if (isLoading) {
    return (
      <Box display="flex" justifyContent="center" py={6}>
        <CircularProgress />
      </Box>
    );
  }

  if (loadError) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">
          {loadError instanceof Error ? loadError.message : 'Failed to load data.'}
        </Alert>
      </Box>
    );
  }

  const milestones = project?.milestones ?? [];

  return (
    <Box sx={{ p: 3, maxWidth: 'var(--content-max-width)', mx: 'auto' }}>
      {/* Breadcrumb */}
      <Box mb={2}>
        <Typography variant="body2" color="text.secondary">
          <Box
            component="span"
            sx={{ cursor: 'pointer', textDecoration: 'underline' }}
            onClick={() => navigate('/projects')}
          >
            Projects
          </Box>
          {' > '}
          <Box
            component="span"
            sx={{ cursor: 'pointer', textDecoration: 'underline' }}
            onClick={() => navigate(`/projects/${code}/issues`)}
          >
            {code}
          </Box>
          {' > '}
          {isEdit ? `Edit Issue #${num}` : 'New Issue'}
        </Typography>
      </Box>

      <Typography variant="h5" mb={3}>
        {isEdit ? `Edit Issue #${num}` : 'New Issue'}
      </Typography>

      {submitError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {submitError}
        </Alert>
      )}

      <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Stack spacing={2}>
          {/* Title */}
          <Controller
            name="title"
            control={control}
            rules={{ required: 'Title is required', maxLength: { value: 200, message: 'Title must be 200 characters or fewer' } }}
            render={({ field }) => (
              <TextField
                {...field}
                label="Title"
                required
                fullWidth
                error={!!errors.title}
                helperText={errors.title?.message}
                inputProps={{ maxLength: 200 }}
              />
            )}
          />

          {/* Description — TipTap */}
          <Box>
            <Typography variant="body2" color="text.secondary" mb={0.5}>
              Description
            </Typography>
            <Box
              sx={{
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: 1,
                p: 1.5,
                minHeight: 150,
                cursor: 'text',
                '& .ProseMirror': {
                  outline: 'none',
                  minHeight: 120,
                },
              }}
              onClick={() => editor?.commands.focus()}
            >
              <EditorContent editor={editor} />
            </Box>
          </Box>

          {/* Select grid */}
          <Grid container spacing={2}>
            {/* Status */}
            <Grid size={{ xs: 12, sm: 6 }}>
              <Controller
                name="status"
                control={control}
                render={({ field }) => (
                  <FormControl fullWidth disabled={!isEdit}>
                    <InputLabel>Status</InputLabel>
                    <Select {...field} label="Status">
                      {STATUS_OPTIONS.map(s => (
                        <MenuItem key={s} value={s}>{s}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                )}
              />
            </Grid>

            {/* Severity */}
            <Grid size={{ xs: 12, sm: 6 }}>
              <Controller
                name="severity"
                control={control}
                rules={{ required: 'Severity is required' }}
                render={({ field }) => (
                  <FormControl fullWidth required error={!!errors.severity}>
                    <InputLabel>Severity</InputLabel>
                    <Select {...field} label="Severity">
                      {SEVERITY_OPTIONS.map(s => (
                        <MenuItem key={s} value={s}>{s}</MenuItem>
                      ))}
                    </Select>
                    {errors.severity && (
                      <FormHelperText>{errors.severity.message}</FormHelperText>
                    )}
                  </FormControl>
                )}
              />
            </Grid>

            {/* Priority */}
            <Grid size={{ xs: 12, sm: 6 }}>
              <Controller
                name="priority"
                control={control}
                rules={{ required: 'Priority is required' }}
                render={({ field }) => (
                  <FormControl fullWidth required error={!!errors.priority}>
                    <InputLabel>Priority</InputLabel>
                    <Select {...field} label="Priority">
                      {PRIORITY_OPTIONS.map(p => (
                        <MenuItem key={p} value={p}>{p}</MenuItem>
                      ))}
                    </Select>
                    {errors.priority && (
                      <FormHelperText>{errors.priority.message}</FormHelperText>
                    )}
                  </FormControl>
                )}
              />
            </Grid>

            {/* Category */}
            <Grid size={{ xs: 12, sm: 6 }}>
              <Controller
                name="category"
                control={control}
                rules={{ required: 'Category is required' }}
                render={({ field }) => (
                  <FormControl fullWidth required error={!!errors.category}>
                    <InputLabel>Category</InputLabel>
                    <Select {...field} label="Category">
                      {CATEGORY_OPTIONS.map(c => (
                        <MenuItem key={c} value={c}>{c}</MenuItem>
                      ))}
                    </Select>
                    {errors.category && (
                      <FormHelperText>{errors.category.message}</FormHelperText>
                    )}
                  </FormControl>
                )}
              />
            </Grid>

            {/* Milestone */}
            <Grid size={{ xs: 12, sm: 6 }}>
              <Controller
                name="milestoneId"
                control={control}
                render={({ field }) => (
                  <FormControl fullWidth>
                    <InputLabel>Milestone</InputLabel>
                    <Select {...field} label="Milestone">
                      <MenuItem value="">
                        <em>(None)</em>
                      </MenuItem>
                      {milestones.map(m => (
                        <MenuItem key={m.id} value={m.id.toString()}>{m.name}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                )}
              />
            </Grid>

            {/* Assignee */}
            <Grid size={{ xs: 12, sm: 6 }}>
              <Controller
                name="assigneeUpn"
                control={control}
                render={({ field }) => (
                  <ADUserSearch
                    value={field.value}
                    onChange={(upn) => field.onChange(upn)}
                    label="Assignee"
                    disabled={false}
                  />
                )}
              />
            </Grid>
          </Grid>

          {/* Resolution Notes — edit mode only */}
          {isEdit && (
            <Controller
              name="resolutionNotes"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Resolution Notes"
                  fullWidth
                  multiline
                  minRows={3}
                />
              )}
            />
          )}

          {/* Actions */}
          <Box display="flex" gap={2}>
            <Button
              type="submit"
              variant="contained"
              disabled={isSubmitting}
              startIcon={isSubmitting ? <CircularProgress size={16} /> : undefined}
            >
              Save
            </Button>
            <Button variant="outlined" onClick={() => navigate(-1)}>
              Cancel
            </Button>
          </Box>
        </Stack>
      </Box>
    </Box>
  );
}
