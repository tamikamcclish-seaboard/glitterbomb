import { useState, useEffect, type ReactNode } from 'react';

interface Props {
  title: string;
  count: number;
  defaultExpanded: boolean;
  children: ReactNode;
}

export function CollapsibleSection({ title, count, defaultExpanded, children }: Props) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  useEffect(() => {
    setExpanded(defaultExpanded);
  }, [defaultExpanded]);

  return (
    <div className="collapsible-section">
      <button
        className="collapsible-header"
        onClick={() => setExpanded(!expanded)}
        type="button"
      >
        <span className={`collapsible-arrow ${expanded ? 'expanded' : ''}`}>&#9654;</span>
        <span className="collapsible-title">{title}</span>
        <span className="collapsible-count">{count}</span>
      </button>
      {expanded && <div className="collapsible-body">{children}</div>}
    </div>
  );
}
