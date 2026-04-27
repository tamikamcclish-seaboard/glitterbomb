import {
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Paper, TableSortLabel, Typography, Box, Card, CardActionArea,
  useMediaQuery,
} from '@mui/material';
import { format } from 'date-fns';
import StatusPill from './StatusPill';
import type { DocumentListItem, DocumentStatus } from '../types/document';

interface DocumentTableProps {
  documents: DocumentListItem[];
  onRowClick: (id: number) => void;
  sortField: string;
  sortOrder: 'asc' | 'desc';
  onSortChange: (field: string) => void;
}

export default function DocumentTable({
  documents,
  onRowClick,
  sortField,
  sortOrder,
  onSortChange,
}: DocumentTableProps) {
  const isMobile = useMediaQuery('(max-width:767px)');

  if (isMobile) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        {documents.map((doc) => (
          <Card key={doc.id} variant="outlined">
            <CardActionArea onClick={() => onRowClick(doc.id)} sx={{ p: 2 }} aria-label={`${doc.name} — ${doc.currentStatus}`}>
              <Typography sx={{ fontWeight: 600, color: 'text.primary', mb: 0.5 }}>{doc.name}</Typography>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="body2" color="text.secondary">{doc.documentType}</Typography>
                <StatusPill status={doc.currentStatus as DocumentStatus} />
              </Box>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                {format(new Date(doc.updatedAt), 'MMM d, yyyy')}
              </Typography>
            </CardActionArea>
          </Card>
        ))}
      </Box>
    );
  }

  return (
    <TableContainer component={Paper} elevation={2} sx={{ borderRadius: 2 }}>
      <Table>
        <TableHead sx={{ bgcolor: '#F3F9FF' }}>
          <TableRow>
            <TableCell sx={{ fontWeight: 700, color: 'primary.main', textTransform: 'uppercase', fontSize: 12 }}>
              Name
            </TableCell>
            <TableCell sx={{ fontWeight: 700, color: 'primary.main', textTransform: 'uppercase', fontSize: 12 }}>
              Type
            </TableCell>
            <TableCell sx={{ fontWeight: 700, color: 'primary.main', textTransform: 'uppercase', fontSize: 12 }}>
              Status
            </TableCell>
            <TableCell
              sx={{ fontWeight: 700, color: 'primary.main', textTransform: 'uppercase', fontSize: 12 }}
              aria-sort={sortField === 'date' ? (sortOrder === 'asc' ? 'ascending' : 'descending') : undefined}
            >
              <TableSortLabel
                active={sortField === 'date'}
                direction={sortField === 'date' ? sortOrder : 'desc'}
                onClick={() => onSortChange('date')}
              >
                Updated
              </TableSortLabel>
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {documents.map((doc) => (
            <TableRow
              key={doc.id}
              hover
              onClick={() => onRowClick(doc.id)}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onRowClick(doc.id); } }}
              tabIndex={0}
              role="link"
              aria-label={`${doc.name} — ${doc.currentStatus}`}
              sx={{ cursor: 'pointer', '&:last-child td': { border: 0 } }}
            >
              <TableCell sx={{ fontWeight: 600, color: 'text.primary' }}>{doc.name}</TableCell>
              <TableCell sx={{ color: 'text.secondary', fontSize: 13 }}>{doc.documentType}</TableCell>
              <TableCell><StatusPill status={doc.currentStatus as DocumentStatus} /></TableCell>
              <TableCell sx={{ color: 'text.secondary', fontSize: 13 }}>
                {format(new Date(doc.updatedAt), 'MMM d, yyyy')}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <Box sx={{ px: 2.5, py: 1.5, fontSize: 13, color: 'text.secondary', borderTop: '1px solid', borderColor: 'divider', bgcolor: '#F5F5F5' }}>
        Showing {documents.length} document{documents.length !== 1 ? 's' : ''}
      </Box>
    </TableContainer>
  );
}
