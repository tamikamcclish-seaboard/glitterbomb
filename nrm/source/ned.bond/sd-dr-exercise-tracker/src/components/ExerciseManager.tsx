import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import DeleteRoundedIcon from '@mui/icons-material/DeleteRounded';
import { format, parseISO } from 'date-fns';
import seaboardFoodsMark from '../../SeaboardFoods_logo.png';
import type { ExerciseSummary } from '../types';

interface ExerciseManagerProps {
  exercises: ExerciseSummary[];
  loading: boolean;
  error: string | null;
  onCreateExercise: (name: string) => Promise<number>;
  onDeleteExercise: (id: number) => Promise<void>;
  onSelectExercise: (id: number) => void;
}

export default function ExerciseManager({
  exercises,
  loading,
  error,
  onCreateExercise,
  onDeleteExercise,
  onSelectExercise,
}: ExerciseManagerProps) {
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<ExerciseSummary | null>(null);

  const handleCreate = async () => {
    if (!newName.trim()) return;
    const id = await onCreateExercise(newName.trim());
    setCreateOpen(false);
    setNewName('');
    onSelectExercise(id);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await onDeleteExercise(deleteTarget.id);
    setDeleteTarget(null);
  };

  return (
    <Box className="exercise-manager">
      {/* Hero header */}
      <Paper className="hero-panel" elevation={0} sx={{ gridTemplateColumns: '1fr' }}>
        <Box className="hero-copy">
          <Box className="hero-brand">
            <img src={seaboardFoodsMark} alt="Seaboard Foods" className="hero-brand__mark" />
          </Box>
          <Typography variant="h1">SD DR Exercise Tracker</Typography>
          <Typography className="hero-description">
            Select an exercise to resume, or create a new one.
          </Typography>
          <Stack direction="row" spacing={1.5} sx={{ mt: 2.5 }}>
            <Button
              variant="contained"
              startIcon={<AddRoundedIcon />}
              onClick={() => setCreateOpen(true)}
            >
              New Exercise
            </Button>
          </Stack>
        </Box>
      </Paper>

      {/* Loading */}
      {loading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      )}

      {/* Error */}
      {error && (
        <Alert severity="error" sx={{ mt: 3 }}>
          {error}
        </Alert>
      )}

      {/* Exercise list */}
      {!loading && !error && exercises.length === 0 && (
        <Alert severity="info" sx={{ mt: 3 }}>
          No exercises yet. Create your first DR exercise to get started.
        </Alert>
      )}

      {!loading && !error && exercises.length > 0 && (
        <Box className="exercise-grid" sx={{ mt: 3 }}>
          {exercises.map((ex) => (
            <Paper
              key={ex.id}
              className="exercise-card"
              elevation={0}
              onClick={() => onSelectExercise(ex.id)}
            >
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                <Typography variant="h3">{ex.name}</Typography>
                <IconButton
                  size="small"
                  aria-label={`Delete ${ex.name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteTarget(ex);
                  }}
                >
                  <DeleteRoundedIcon fontSize="small" />
                </IconButton>
              </Box>
              {ex.coordinator && (
                <Typography className="exercise-card__meta">
                  Coordinator: {Array.isArray(ex.coordinator) ? ex.coordinator.join(', ') : ex.coordinator}
                </Typography>
              )}
              {(ex.startDate || ex.endDate) && (
                <Typography className="exercise-card__meta">
                  {ex.startDate ? format(parseISO(ex.startDate), 'MMM d, yyyy') : '—'} → {ex.endDate ? format(parseISO(ex.endDate), 'MMM d, yyyy') : '—'}
                </Typography>
              )}
              <Typography className="exercise-card__meta" sx={{ mt: 'auto', pt: 1 }}>
                Updated {format(new Date(ex.updatedAt), "MMM d, yyyy 'at' h:mm a")}
              </Typography>
            </Paper>
          ))}
        </Box>
      )}

      {/* Create dialog */}
      <Dialog
        open={createOpen}
        onClose={() => { setCreateOpen(false); setNewName(''); }}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>New Exercise</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Exercise name"
            fullWidth
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && newName.trim()) {
                handleCreate();
              }
            }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => { setCreateOpen(false); setNewName(''); }}>Cancel</Button>
          <Button
            variant="contained"
            disabled={!newName.trim()}
            onClick={handleCreate}
          >
            Create
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete confirmation dialog */}
      <Dialog
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>Delete exercise?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Delete exercise &lsquo;{deleteTarget?.name}&rsquo;? This cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button color="error" variant="contained" onClick={handleDelete}>
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
