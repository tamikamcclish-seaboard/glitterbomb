import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

interface SectionHeaderProps {
  title: string;
}

export default function SectionHeader({ title }: SectionHeaderProps) {
  return (
    <Box component="section" sx={{ display: 'flex', alignItems: 'center', mb: 2, mt: 3 }}>
      <Box
        sx={{
          width: 4,
          height: 28,
          backgroundColor: 'primary.main',
          borderRadius: 1,
          mr: 1.5,
        }}
      />
      <Typography variant="h6" component="h2">
        {title}
      </Typography>
    </Box>
  );
}
