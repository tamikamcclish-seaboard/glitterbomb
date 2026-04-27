import { formatDistanceToNow, format } from 'date-fns';

interface Props {
  iso: string;
  /** When true show relative "5 minutes ago", otherwise show full date */
  relative?: boolean;
}

export function Timestamp({ iso, relative = false }: Props) {
  const date = new Date(iso);
  if (relative) {
    return (
      <span title={format(date, 'PPpp')}>
        {formatDistanceToNow(date, { addSuffix: true })}
      </span>
    );
  }
  return <span>{format(date, 'MMM d, yyyy HH:mm:ss')}</span>;
}
