import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import SupplyCard from '../components/SupplyCard';

export default function CatalogPage() {
  const { currentFarm } = useAuth();
  const [supplies, setSupplies] = useState([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  useEffect(() => {
    if (!currentFarm) return;
    fetch(`/api/supplies?farmId=${encodeURIComponent(currentFarm.id)}`)
      .then(res => res.json())
      .then(setSupplies);
  }, [currentFarm]);

  const categories = ['All', ...new Set(supplies.map(s => s.category))];

  const filtered = supplies.filter(s => {
    const q = search.toLowerCase();
    const matchesSearch = s.name.toLowerCase().includes(q) ||
      s.description.toLowerCase().includes(q);
    const matchesCategory = categoryFilter === 'All' || s.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  // Show eligible items first, restricted items after
  const sorted = [...filtered].sort((a, b) => (b.eligible ? 1 : 0) - (a.eligible ? 1 : 0));

  if (!currentFarm) return <p>Loading farms...</p>;

  return (
    <div className="catalog-page">
      <div className="page-header">
        <h2>Supply Catalog</h2>
        <p>
          Browsing as: <strong>{currentFarm.name}</strong> ({currentFarm.farmType} farm)
        </p>
      </div>

      <div className="catalog-filters">
        <input
          type="text"
          placeholder="Search supplies..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="search-input"
        />
        <select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)}>
          {categories.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div className="catalog-summary">
        <span className="eligible-count">
          ✅ {sorted.filter(s => s.eligible).length} eligible
        </span>
        <span className="restricted-count">
          ⚠ {sorted.filter(s => !s.eligible).length} restricted
        </span>
      </div>

      <div className="supply-grid">
        {sorted.map(s => <SupplyCard key={s.id} supply={s} />)}
      </div>
    </div>
  );
}
