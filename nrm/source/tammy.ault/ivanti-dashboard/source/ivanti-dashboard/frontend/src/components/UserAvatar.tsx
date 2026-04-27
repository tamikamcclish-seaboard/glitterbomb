import Avatar from '@mui/material/Avatar';
import Tooltip from '@mui/material/Tooltip';

interface UserAvatarProps {
  name: string;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return '';
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? parts[parts.length - 1]![0] ?? '' : '';
  return (first + last).toUpperCase();
}

export default function UserAvatar({ name }: UserAvatarProps) {
  return (
    <Tooltip title={name}>
      <Avatar
        sx={{
          bgcolor: 'primary.main',
          width: 36,
          height: 36,
          fontSize: '0.875rem',
          border: '2px solid rgba(255,255,255,0.6)',
        }}
      >
        {getInitials(name)}
      </Avatar>
    </Tooltip>
  );
}
