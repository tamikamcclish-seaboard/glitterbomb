import { createBrowserRouter, Navigate } from 'react-router-dom';
import AppShell from '../components/AppShell';
import ShopHome from '../pages/ShopHome';
import CategoryView from '../pages/CategoryView';
import CatalogManagement from '../pages/CatalogManagement';
import PurchaseRequests from '../pages/PurchaseRequests';

const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <Navigate to="/shop" replace /> },
      { path: 'shop', element: <ShopHome /> },
      { path: 'shop/:category', element: <CategoryView /> },
      { path: 'admin/catalog', element: <CatalogManagement /> },
      { path: 'admin/requests', element: <PurchaseRequests /> },
    ],
  },
]);

export default router;
