import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function Navbar() {
  const { farms, currentFarm, setCurrentFarm, role, setRole } = useAuth();
  const { cart } = useCart();

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <h1>🌾 Supply Allocation Guidance</h1>
      </div>

      <div className="navbar-links">
        <Link to="/">Catalog</Link>
        <Link to="/cart">Cart ({cart.length})</Link>
        <Link to="/bulk-order">Bulk Order</Link>
        <Link to="/orders">Orders</Link>
        {role === 'admin' && <Link to="/admin">Admin</Link>}
      </div>

      <div className="navbar-controls">
        <select value={role} onChange={e => setRole(e.target.value)}>
          <option value="farm-user">Farm User</option>
          <option value="admin">Admin</option>
        </select>
        {currentFarm && (
          <select
            value={currentFarm.id}
            onChange={e => setCurrentFarm(farms.find(f => f.id === e.target.value))}
          >
            {farms.map(f => (
              <option key={f.id} value={f.id}>{f.name}</option>
            ))}
          </select>
        )}
      </div>
    </nav>
  );
}
