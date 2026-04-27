import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

export default function OrdersPage() {
  const { currentFarm } = useAuth();
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    if (!currentFarm) return;
    fetch(`/api/orders?farmId=${encodeURIComponent(currentFarm.id)}`)
      .then(res => res.json())
      .then(setOrders);
  }, [currentFarm]);

  if (!currentFarm) return <p>Loading...</p>;

  return (
    <div className="orders-page">
      <h2>Order History</h2>
      <p>Orders for: <strong>{currentFarm.name}</strong></p>

      {orders.length === 0 && (
        <p style={{ marginTop: '1rem', color: '#666' }}>No orders found for this farm.</p>
      )}

      {orders.map(order => (
        <div key={order.id} className="order-card">
          <div className="order-header">
            <span><strong>Order:</strong> {order.id.slice(0, 8)}...</span>
            <span><strong>Date:</strong> {new Date(order.createdAt).toLocaleDateString()}</span>
            <span className="order-status">{order.status}</span>
          </div>

          <table className="order-items-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Qty</th>
                <th>Unit</th>
                <th>Price</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item, i) => (
                <tr key={i}>
                  <td>{item.name}</td>
                  <td>{item.quantity}</td>
                  <td>{item.unit}</td>
                  <td>${item.pricePerUnit.toFixed(2)}</td>
                  <td>${item.lineTotal.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="order-total">
            <strong>Total: ${order.total.toFixed(2)}</strong>
          </div>
        </div>
      ))}
    </div>
  );
}
