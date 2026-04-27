import { useState, useEffect } from 'react';

export default function AdminPage() {
  const [tab, setTab] = useState('farms');
  const [farms, setFarms] = useState([]);
  const [supplies, setSupplies] = useState([]);
  const [rules, setRules] = useState([]);

  const loadData = () => {
    fetch('/api/admin/farms').then(r => r.json()).then(setFarms);
    fetch('/api/admin/supplies').then(r => r.json()).then(setSupplies);
    fetch('/api/admin/rules').then(r => r.json()).then(setRules);
  };

  useEffect(() => { loadData(); }, []);

  const handleDelete = async (type, id) => {
    await fetch(`/api/admin/${type}/${id}`, { method: 'DELETE' });
    loadData();
  };

  return (
    <div className="admin-page">
      <h2>Admin Panel</h2>
      <div className="admin-tabs">
        {['farms', 'supplies', 'rules'].map(t => (
          <button
            key={t}
            className={tab === t ? 'active' : ''}
            onClick={() => setTab(t)}
          >
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {tab === 'farms' && (
        <FarmsTab farms={farms} onDelete={id => handleDelete('farms', id)} onRefresh={loadData} />
      )}
      {tab === 'supplies' && (
        <SuppliesTab supplies={supplies} onDelete={id => handleDelete('supplies', id)} onRefresh={loadData} />
      )}
      {tab === 'rules' && (
        <RulesTab rules={rules} supplies={supplies} onDelete={id => handleDelete('rules', id)} onRefresh={loadData} />
      )}
    </div>
  );
}

/* ── Farms Tab ── */
function FarmsTab({ farms, onDelete, onRefresh }) {
  const empty = { name: '', farmType: 'hog', location: '', equipment: '', certifications: '' };
  const [form, setForm] = useState(empty);

  const handleSubmit = async (e) => {
    e.preventDefault();
    await fetch('/api/admin/farms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: form.name,
        farmType: form.farmType,
        location: form.location,
        equipment: form.equipment.split(',').map(s => s.trim()).filter(Boolean),
        certifications: form.certifications.split(',').map(s => s.trim()).filter(Boolean)
      })
    });
    setForm(empty);
    onRefresh();
  };

  return (
    <div>
      <table className="admin-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Type</th>
            <th>Location</th>
            <th>Equipment</th>
            <th>Certifications</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {farms.map(f => (
            <tr key={f.id}>
              <td>{f.name}</td>
              <td>{f.farmType}</td>
              <td>{f.location}</td>
              <td>{(f.equipment || []).join(', ')}</td>
              <td>{(f.certifications || []).join(', ')}</td>
              <td>
                <button className="btn btn-danger" onClick={() => onDelete(f.id)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <form className="admin-form" onSubmit={handleSubmit}>
        <h3>Add Farm</h3>
        <div className="form-group">
          <label>Name</label>
          <input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} required />
        </div>
        <div className="form-group">
          <label>Farm Type</label>
          <select value={form.farmType} onChange={e => setForm(p => ({ ...p, farmType: e.target.value }))}>
            <option value="hog">Hog</option>
            <option value="poultry">Poultry</option>
            <option value="grain">Grain</option>
          </select>
        </div>
        <div className="form-group">
          <label>Location</label>
          <input value={form.location} onChange={e => setForm(p => ({ ...p, location: e.target.value }))} required />
        </div>
        <div className="form-group">
          <label>Equipment (comma-separated)</label>
          <input
            value={form.equipment}
            onChange={e => setForm(p => ({ ...p, equipment: e.target.value }))}
            placeholder="feeding-system, climate-control"
          />
        </div>
        <div className="form-group">
          <label>Certifications (comma-separated)</label>
          <input
            value={form.certifications}
            onChange={e => setForm(p => ({ ...p, certifications: e.target.value }))}
            placeholder="organic, pork-quality-assurance"
          />
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary">Add Farm</button>
        </div>
      </form>
    </div>
  );
}

/* ── Supplies Tab ── */
function SuppliesTab({ supplies, onDelete, onRefresh }) {
  const empty = { name: '', description: '', category: '', unit: '', pricePerUnit: '' };
  const [form, setForm] = useState(empty);

  const handleSubmit = async (e) => {
    e.preventDefault();
    await fetch('/api/admin/supplies', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, pricePerUnit: parseFloat(form.pricePerUnit) })
    });
    setForm(empty);
    onRefresh();
  };

  return (
    <div>
      <table className="admin-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Category</th>
            <th>Unit</th>
            <th>Price</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {supplies.map(s => (
            <tr key={s.id}>
              <td>{s.name}</td>
              <td>{s.category}</td>
              <td>{s.unit}</td>
              <td>${s.pricePerUnit.toFixed(2)}</td>
              <td>
                <button className="btn btn-danger" onClick={() => onDelete(s.id)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <form className="admin-form" onSubmit={handleSubmit}>
        <h3>Add Supply Item</h3>
        <div className="form-group">
          <label>Name</label>
          <input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} required />
        </div>
        <div className="form-group">
          <label>Description</label>
          <textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} required />
        </div>
        <div className="form-group">
          <label>Category</label>
          <input value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))} required placeholder="Feed, Seed, Equipment, Health..." />
        </div>
        <div className="form-group">
          <label>Unit</label>
          <input value={form.unit} onChange={e => setForm(p => ({ ...p, unit: e.target.value }))} required placeholder="50lb bag, each, gallon..." />
        </div>
        <div className="form-group">
          <label>Price Per Unit ($)</label>
          <input type="number" step="0.01" min="0" value={form.pricePerUnit} onChange={e => setForm(p => ({ ...p, pricePerUnit: e.target.value }))} required />
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary">Add Supply</button>
        </div>
      </form>
    </div>
  );
}

/* ── Eligibility Rules Tab ── */
function RulesTab({ rules, supplies, onDelete, onRefresh }) {
  const empty = { supplyItemId: '', ruleType: 'farmType', allowedValues: '', requiredValues: '', explanation: '' };
  const [form, setForm] = useState(empty);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      supplyItemId: form.supplyItemId,
      ruleType: form.ruleType,
      explanation: form.explanation
    };
    if (form.ruleType === 'farmType') {
      payload.allowedValues = form.allowedValues.split(',').map(s => s.trim()).filter(Boolean);
    } else {
      payload.requiredValues = form.requiredValues.split(',').map(s => s.trim()).filter(Boolean);
    }
    await fetch('/api/admin/rules', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    setForm(empty);
    onRefresh();
  };

  const getSupplyName = (id) => supplies.find(s => s.id === id)?.name || id;

  return (
    <div>
      <table className="admin-table">
        <thead>
          <tr>
            <th>Supply</th>
            <th>Rule Type</th>
            <th>Condition</th>
            <th>Explanation</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {rules.map(r => (
            <tr key={r.id}>
              <td>{getSupplyName(r.supplyItemId)}</td>
              <td>{r.ruleType}</td>
              <td>
                {r.allowedValues
                  ? `Allowed: ${r.allowedValues.join(', ')}`
                  : `Required: ${(r.requiredValues || []).join(', ')}`}
              </td>
              <td style={{ maxWidth: '300px', fontSize: '0.82rem' }}>{r.explanation}</td>
              <td>
                <button className="btn btn-danger" onClick={() => onDelete(r.id)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <form className="admin-form" onSubmit={handleSubmit}>
        <h3>Add Eligibility Rule</h3>
        <div className="form-group">
          <label>Supply Item</label>
          <select
            value={form.supplyItemId}
            onChange={e => setForm(p => ({ ...p, supplyItemId: e.target.value }))}
            required
          >
            <option value="">-- Select --</option>
            {supplies.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label>Rule Type</label>
          <select value={form.ruleType} onChange={e => setForm(p => ({ ...p, ruleType: e.target.value }))}>
            <option value="farmType">Farm Type</option>
            <option value="equipment">Equipment</option>
            <option value="certification">Certification</option>
          </select>
        </div>
        {form.ruleType === 'farmType' ? (
          <div className="form-group">
            <label>Allowed Farm Types (comma-separated)</label>
            <input
              value={form.allowedValues}
              onChange={e => setForm(p => ({ ...p, allowedValues: e.target.value }))}
              placeholder="hog, poultry, grain"
              required
            />
          </div>
        ) : (
          <div className="form-group">
            <label>Required Values (comma-separated)</label>
            <input
              value={form.requiredValues}
              onChange={e => setForm(p => ({ ...p, requiredValues: e.target.value }))}
              placeholder="organic, climate-control..."
              required
            />
          </div>
        )}
        <div className="form-group">
          <label>Explanation (shown to farm users)</label>
          <textarea
            value={form.explanation}
            onChange={e => setForm(p => ({ ...p, explanation: e.target.value }))}
            required
            placeholder="Why is this item restricted for farms that don't meet the criteria?"
          />
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn-primary">Add Rule</button>
        </div>
      </form>
    </div>
  );
}
