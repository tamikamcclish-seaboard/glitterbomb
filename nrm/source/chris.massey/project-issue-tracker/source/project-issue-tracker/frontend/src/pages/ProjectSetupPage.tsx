import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Alert, Box, CircularProgress, Typography } from '@mui/material';
import { projectService } from '../services/projectService';
import ProjectSetupForm from '../components/projects/ProjectSetupForm';

export default function ProjectSetupPage() {
  const { code } = useParams<{ code: string }>();
  const isEdit = !!code;

  const { data: project, isLoading, error } = useQuery({
    queryKey: ['project', code],
    queryFn: () => projectService.getProjectByCode(code!),
    enabled: isEdit,
  });

  if (isEdit && isLoading) {
    return (
      <Box display="flex" justifyContent="center" py={6}>
        <CircularProgress />
      </Box>
    );
  }

  if (isEdit && error) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">
          {error instanceof Error ? error.message : 'Failed to load project.'}
        </Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3, maxWidth: 'var(--content-max-width)', mx: 'auto' }}>
      <Typography variant="h4" mb={3}>
        {isEdit ? `Edit Project: ${project?.name ?? code}` : 'New Project'}
      </Typography>
      <ProjectSetupForm project={project} />
    </Box>
  );
}
