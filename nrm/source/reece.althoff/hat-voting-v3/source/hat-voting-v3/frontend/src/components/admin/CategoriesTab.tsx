import { useState } from 'react';
import { useAppContext } from '../../context/AppContext';
import { addCategory, deleteCategory } from '../../api';

export function CategoriesTab() {
  const { serverState } = useAppContext();
  const [newName, setNewName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!serverState) return <p className="text-muted">Loading…</p>;
  const { categories } = serverState;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newName.trim();
    if (!name) { setError('Name is required.'); return; }
    if (name.length > 100) { setError('Name must be 100 characters or fewer.'); return; }
    setLoading(true); setError('');
    try {
      await addCategory(name);
      setNewName('');
    } catch (err: unknown) {
      const e = err as { body?: { error?: string } };
      setError(e?.body?.error === 'name_taken' ? 'A category with that name already exists.' : 'Failed to add category.');
    } finally { setLoading(false); }
  };

  const handleDelete = async (id: number, name: string) => {
    if (!window.confirm(`Delete category "${name}"? All votes in this category will be lost.`)) return;
    try { await deleteCategory(id); }
    catch { alert('Failed to delete category.'); }
  };

  return (
    <div>
      <div className="card" style={{ marginBottom: '1rem' }}>
        <h4 style={{ marginBottom: '0.75rem' }}>Add Category</h4>
        <form onSubmit={handleAdd} style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <input
            className="input"
            style={{ flex: 1, minWidth: 180 }}
            placeholder="Category name (1–100 chars)"
            value={newName}
            maxLength={100}
            onChange={e => setNewName(e.target.value)}
          />
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Adding…' : 'Add'}
          </button>
        </form>
        {error && <p className="text-error">{error}</p>}
      </div>

      <div className="card">
        <h4 style={{ marginBottom: '0.75rem' }}>Categories ({categories.length})</h4>
        {categories.length === 0 ? (
          <p className="text-muted">No categories yet.</p>
        ) : (
          <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            {categories.map(cat => (
              <li key={cat.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                <span>{cat.name}</span>
                <button
                  className="btn btn-danger"
                  style={{ fontSize: '0.75rem', padding: '0.2rem 0.6rem' }}
                  onClick={() => handleDelete(cat.id, cat.name)}
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
