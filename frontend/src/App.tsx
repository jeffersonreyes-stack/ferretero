import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';
import Login from './pages/Login';
import DashboardLayout from './layouts/DashboardLayout';
import Inventario from './pages/Inventario';
import Despachos from './pages/Despachos';
import Pagos from './pages/Pagos';
import Descuentos from './pages/Descuentos';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { session, loading } = useAuth();

  if (loading) return <div className="h-screen flex items-center justify-center">Cargando...</div>;
  if (!session) return <Navigate to="/login" replace />;

  return <>{children}</>;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route
          path="/"
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Inventario />} />
          <Route path="despachos" element={<Despachos />} />
          <Route path="pagos" element={<Pagos />} />
          <Route path="descuentos" element={<Descuentos />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
