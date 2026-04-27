import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function BulkOrderPage() {
  const { currentFarm } = useAuth();
  const [supplies, setSupplies] = useState([]);
  const [rows, setRows] = useState([{ supplyItemId: '', quantity: 1 }]);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!currentFarm) return;
    fetch(`/api/supplies?farmId=${encodeURIComponent(currentFarm.id)}`)
      .then(res => res.json())
      .then(setSupplies);
  }, [currentFarm]);

  const eligibleSupplies = supplies.filter(s => s.eligible);

  const addRow = () => setRows(prev => [...prev, { supplyItemId: '', quantity: 1 }]);

  const removeRow = (idx) => setRows(prev => prev.filter((_, i) => i !== idx));

  const updateRow = (idx, field, value) => {
    setRows(prev => prev.map((row, i) => i === idx ? { ...row, [field]: value } : row));
  };

  const handleSubmit = async () => {
    const validItems = rows.filter(r => r.supplyItemId && r.quantity > 0);
    if (validItems.length === 0) return;

    setSubmitting(true);
    setResult(null);

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ farmId: currentFarm.id, items: validItems })
      });
      const data = await res.json();

      if (res.ok) {
        setResult({ success: true, order: data });
        setRows([{ supplyItemId: '', quantity: 1 }]);
      } else {
        setResult({ success: false, error: data });
      }
    } catch {
      setResult({ success: false, error: { error: 'Network error' } });
    } finally {
      setSubmitting(false);
    }
  };

  if (!currentFarm) return <p>Loading...</p>;

  return (
    <div className="bulk-order-page">
      <h2>Bulk Order</h2>
      <p>Quickly order multiple eligible supplies for <strong>{currentFarm.name}</strong></p>

      <table className="bulk-table">
        <thead>
          <tr>
            <th>Supply Item</th>
            <th>Quantity</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => (
            <tr key={idx}>
              <td>
                <select
                  value={row.supplyItemId}
                  onChange={e => updateRow(idx, 'supplyItemId', e.target.value)}
                >
                  <option value="">-- Select Supply --</option>
                  {eligibleSupplies.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.name} (${s.pricePerUnit.toFixed(2)} / {s.unit})
                    </option>
                  ))}
                </select>
              </td>
              <td>
                <input
                  type="number"
                  min="1"
                  value={row.quantity}
                  onChange={e => updateRow(idx, 'quantity', parseInt(e.target.value) || 1)}
                  className="qty-input"
                />
              </td>
              <td>
                <button
                  onClick={() => removeRow(idx)}
                  className="btn btn-danger"
                  disabled={rows.length === 1}
                >
                  ✕
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="bulk-actions">
        <button onClick={addRow} className="btn btn-secondary">+ Add Row</button>
        <button onClick={handleSubmit} disabled={submitting} className="btn btn-primary">
          {submitting ? 'Submitting...' : 'Submit Bulk Order'}
        </button>
      </div>

      {result?.success && (
        <div className="result-success">
          <h3>✅ Bulk Order Submitted!</h3>
          <p>Order ID: {result.order.id}</p>
          <p>Total: ${result.order.total.toFixed(2)}</p>
          <button onClick={() => navigate('/orders')} className="btn btn-primary" style={{ marginTop: '0.8rem' }}>
            View Orders
          </button>
        </div>
      )}

      {result && !result.success && (
        <div className="result-error">
          <h3>❌ Bulk Order Failed</h3>
          <p>{result.error.error}</p>
          {result.error.violations && (
            <ul>
              {result.error.violations.map((v, i) => (
                <li key={i}>
                  <strong>{v.name || v.supplyItemId}</strong>: {v.reasons.join('; ')}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
