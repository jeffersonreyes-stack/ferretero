import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { CreditCard, Search, FileText } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

type PaymentOrder = {
  id: string;
  total_amount: number;
  status: string;
  payment_method: string | null;
  payment_id: string | null;
  created_at: string;
  buyer_id: string;
  buyer?: {
    name: string;
    email: string;
  };
};

export default function Pagos() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<PaymentOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchPayments();
  }, []);

  const fetchPayments = async () => {
    if (!user) return;

    setLoading(true);
    const { data, error } = await supabase
      .from('orders')
      .select(`
        id, total_amount, status, payment_method, payment_id, created_at, buyer_id,
        buyer:profiles!buyer_id(name, email)
      `)
      .order('created_at', { ascending: false });

    if (!error && data) {
      setOrders(data as unknown as PaymentOrder[]);
    }
    setLoading(false);
  };

  const getPaymentStatusBadge = (status: string) => {
    // If it's paid, processing, shipped, or delivered, payment is conceptually "done" or "received"
    if (['paid', 'processing', 'shipped', 'delivered'].includes(status)) {
      return <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">Pagado</span>;
    }
    if (status === 'cancelled') {
      return <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-red-100 text-red-800">Cancelado</span>;
    }
    return <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-yellow-100 text-yellow-800">Pendiente de Pago</span>;
  };

  const getPaymentMethodLabel = (method: string | null) => {
    if (!method) return 'No especificado';
    const methods: Record<string, string> = {
      pse: 'PSE',
      transfer: 'Transferencia',
      cash: 'Efectivo',
    };
    return methods[method] || method;
  };

  const filteredOrders = orders.filter(o =>
    o.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (o.buyer?.name && o.buyer.name.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Gestión de Pagos</h1>
      </div>

      {/* Resumen Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 flex items-center">
          <div className="p-3 rounded-full bg-green-100 text-green-600 mr-4">
            <CreditCard className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-medium text-gray-500">Pagos Recibidos</p>
            <p className="text-2xl font-semibold text-gray-900">
              ${orders.filter(o => ['paid', 'processing', 'shipped', 'delivered'].includes(o.status)).reduce((sum, o) => sum + o.total_amount, 0).toLocaleString()}
            </p>
          </div>
        </div>
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 flex items-center">
          <div className="p-3 rounded-full bg-yellow-100 text-yellow-600 mr-4">
            <CreditCard className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-medium text-gray-500">Pagos Pendientes</p>
            <p className="text-2xl font-semibold text-gray-900">
              ${orders.filter(o => o.status === 'pending').reduce((sum, o) => sum + o.total_amount, 0).toLocaleString()}
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center space-x-4 bg-white p-4 rounded-lg shadow-sm border border-gray-200">
        <Search className="w-5 h-5 text-gray-400" />
        <input
          type="text"
          placeholder="Buscar pagos por ID de pedido o cliente..."
          className="flex-1 border-none focus:ring-0 text-sm"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Pedido / Fecha
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Cliente
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Método de Pago
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Monto Total
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Estado del Pago
                </th>
                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Evidencia
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-4 text-center text-sm text-gray-500">Cargando...</td>
                </tr>
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-4 text-center text-sm text-gray-500">No hay pagos registrados.</td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">#{order.id.split('-')[0]}</div>
                      <div className="text-sm text-gray-500">{new Date(order.created_at).toLocaleDateString()}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{order.buyer?.name || 'Cliente anónimo'}</div>
                      <div className="text-sm text-gray-500">{order.buyer?.email || '-'}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{getPaymentMethodLabel(order.payment_method)}</div>
                      {order.payment_id && <div className="text-xs text-gray-500">Ref: {order.payment_id}</div>}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">
                      ${order.total_amount.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getPaymentStatusBadge(order.status)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button className="text-gray-400 hover:text-blue-600" title="Ver comprobante (si aplica)">
                        <FileText className="w-5 h-5 inline" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
