import { useState, type FormEvent } from 'react';

interface Props {
  onSearch: (query: string) => void;
  loading: boolean;
}

export function NLSearchBar({ onSearch, loading }: Props) {
  const [query, setQuery] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (query.trim().length >= 5) {
      onSearch(query.trim());
    }
  };

  return (
    <form className="nl-search-bar" onSubmit={handleSubmit}>
      <div className="nl-label">
        <span className="nl-icon">✨</span>
        <span>Ask in plain English</span>
      </div>
      <div className="nl-input-row">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder='e.g. "Find all users with an erpsuites email address"'
        />
        <button type="submit" disabled={loading || query.trim().length < 5}>
          {loading ? 'Thinking...' : 'Ask'}
        </button>
      </div>
    </form>
  );
}
