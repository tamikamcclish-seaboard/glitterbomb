import { useState } from 'react';
import { useCart } from '../context/CartContext';

export default function SupplyCard({ supply }) {
  const { addToCart } = useCart();
  const [qty, setQty] = useState(1);

  return (
    <div className={`supply-card ${!supply.eligible ? 'restricted' : ''}`}>
      <div className="supply-card-header">
        <h3>{supply.name}</h3>
        <span className="category-badge">{supply.category}</span>
      </div>

      <p className="supply-description">{supply.description}</p>

      <div className="supply-details">
        ${supply.pricePerUnit.toFixed(2)} / {supply.unit}
      </div>

      {!supply.eligible && (
        <div className="restriction-warning">
          <strong>⚠ Restricted</strong>
          <ul>
            {supply.restrictions.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </div>
      )}

      {supply.eligible && (
        <div className="supply-actions">
          <input
            type="number"
            min="1"
            value={qty}
            onChange={e => setQty(Math.max(1, parseInt(e.target.value) || 1))}
            className="qty-input"
          />
          <button
            onClick={() => { addToCart(supply, qty); setQty(1); }}
            className="btn btn-primary"
          >
            Add to Cart
          </button>
        </div>
      )}
    </div>
  );
}
