import { useState } from 'react';

interface Props {
  value: string;
  onChange: (val: string) => void;
  disabled?: boolean;
}

export function ApiKeyInput({ value, onChange, disabled }: Props) {
  const [isMasked, setIsMasked] = useState(false);

  return (
    <div className="relative">
      <input
        type={isMasked ? 'password' : 'text'}
        value={value}
        onChange={e => onChange(e.target.value)}
        onBlur={() => setIsMasked(value.length > 0)}
        onFocus={() => setIsMasked(false)}
        disabled={disabled}
        autoComplete="off"
        spellCheck={false}
        placeholder="sk-ant-admin…"
        className="w-full border border-stroke rounded-lg px-3 py-2 text-sm font-mono text-body-text focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary disabled:opacity-50 disabled:bg-gray-50"
        aria-label="Anthropic Admin API key"
      />
    </div>
  );
}
