import { useState } from 'react';
import { Modal } from './ui/Modal';
import { PrimaryButton } from './ui/PrimaryButton';
import { SecondaryButton } from './ui/SecondaryButton';
import { RadioGroup } from './ui/RadioGroup';
import type { LinkerData } from '../../shared/types';

interface ImportDialogProps {
  open: boolean;
  data: LinkerData | null;
  onImport: (mode: 'replace' | 'merge') => void;
  onCancel: () => void;
}

export function ImportDialog({ open, data, onImport, onCancel }: ImportDialogProps) {
  const [mode, setMode] = useState<'replace' | 'merge'>('merge');

  if (!data) return null;

  const nodeCount = countNodes(data.tree);

  return (
    <Modal
      open={open}
      onClose={onCancel}
      title="📥 Import Links"
      footer={
        <>
          <SecondaryButton onClick={onCancel}>Cancel</SecondaryButton>
          <PrimaryButton onClick={() => onImport(mode)}>Import</PrimaryButton>
        </>
      }
    >
      <div style={{ marginBottom: 14 }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 4 }}>File Info</div>
        <div
          style={{
            padding: '8px 12px',
            background: 'var(--card-bg)',
            borderRadius: 6,
            fontSize: 13,
          }}
        >
          Version {data.version} — {nodeCount} node{nodeCount !== 1 ? 's' : ''}
        </div>
      </div>
      <RadioGroup
        label="Import Mode"
        value={mode}
        onChange={(v) => setMode(v as 'replace' | 'merge')}
        options={[
          { label: 'Replace', description: 'Overwrite current tree with imported data', value: 'replace' },
          { label: 'Merge', description: 'Add imported data to current tree', value: 'merge' },
        ]}
      />
    </Modal>
  );
}

function countNodes(tree: import('../../shared/types').TreeNode[]): number {
  let count = 0;
  for (const node of tree) {
    count++;
    if (node.children) count += countNodes(node.children);
  }
  return count;
}
