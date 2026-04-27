import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function CartPage() {
  const { currentFarm } = useAuth();
  const { cart, removeFromCart, updateQuantity, clearCart, cartTotal } = useCart();
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const navigate = useNavigate();

  const handleSubmit = async () => {
    if (!currentFarm || cart.length === 0) return;
    setSubmitting(true);
    setResult(null);

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          farmId: currentFarm.id,
          items: cart.map(item => ({
            supplyItemId: item.supplyItemId,
            quantity: item.quantity
          }))
        })
      });
      const data = await res.json();

      if (res.ok) {
        setResult({ success: true, order: data });
        clearCart();
      } else {
        setResult({ success: false, error: data });
      }
    } catch {
      setResult({ success: false, error: { error: 'Network error' } });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="cart-page">
      <h2>Shopping Cart</h2>

      {cart.length === 0 && !result && (
        <p className="empty-cart">Your cart is empty. Browse the catalog to add items.</p>
      )}

      {cart.length > 0 && (
        <>
          <table className="cart-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Unit</th>
                <th>Price</th>
                <th>Qty</th>
                <th>Line Total</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {cart.map(item => (
                <tr key={item.supplyItemId}>
                  <td>{item.name}</td>
                  <td>{item.unit}</td>
                  <td>${item.pricePerUnit.toFixed(2)}</td>
                  <td>
                    <input
                      type="number"
                      min="1"
                      value={item.quantity}
                      onChange={e => updateQuantity(item.supplyItemId, parseInt(e.target.value) || 0)}
                      className="qty-input"
                    />
                  </td>
                  <td>${(item.quantity * item.pricePerUnit).toFixed(2)}</td>
                  <td>
                    <button onClick={() => removeFromCart(item.supplyItemId)} className="btn btn-danger">
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="cart-footer">
            <strong>Total: ${cartTotal.toFixed(2)}</strong>
            <button onClick={handleSubmit} disabled={submitting} className="btn btn-primary">
              {submitting ? 'Submitting...' : 'Submit Order'}
            </button>
          </div>
        </>
      )}

      {result?.success && (
        <div className="result-success">
          <h3>✅ Order Submitted Successfully!</h3>
          <p>Order ID: {result.order.id}</p>
          <p>Total: ${result.order.total.toFixed(2)}</p>
          <button onClick={() => navigate('/orders')} className="btn btn-primary" style={{ marginTop: '0.8rem' }}>
            View Orders
          </button>
        </div>
      )}

      {result && !result.success && (
        <div className="result-error">
          <h3>❌ Order Failed</h3>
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
