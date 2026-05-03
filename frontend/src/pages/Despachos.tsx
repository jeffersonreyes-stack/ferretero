import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Search, Eye } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

type Order = {
  id: string;
  total_amount: number;
  status: string;
  delivery_address: string;
  created_at: string;
  buyer_id: string;
  buyer?: {
    name: string;
    email: string;
    phone: string;
  };
};

export default function Despachos() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Detail Modal state
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [orderItems, setOrderItems] = useState<any[]>([]);

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    if (!user) return;

    setLoading(true);
    // Para vendedores, los pedidos relacionados con sus productos
    // Por simplicidad, traeremos todos los pedidos que tienen items del vendedor (usando un query simple o una vista si la tuvieramos)
    // Aquí usamos una query a orders, pero deberíamos filtrar por vendedor según el esquema.
    // En supabase: orders -> order_items -> products.vendor_id = auth.uid()
    // Esto requiere un left join, pero Supabase JS lo hace así:
    const { data, error } = await supabase
      .from('orders')
      .select(`
        id, total_amount, status, delivery_address, created_at, buyer_id,
        buyer:profiles!buyer_id(name, email, phone)
      `)
      .order('created_at', { ascending: false });

    // Nota: el RLS que proporcionaste "Vendors can see related orders" ya filtra automáticamente los pedidos
    // a los que el vendedor tiene acceso.

    if (!error && data) {
      setOrders(data as unknown as Order[]);
    }
    setLoading(false);
  };

  const fetchOrderDetails = async (orderId: string) => {
    const { data, error } = await supabase
      .from('order_items')
      .select(`
        id, quantity, unit_price,
        product:products(name, brand, unit_measure)
      `)
      .eq('order_id', orderId);

    if (!error && data) {
      setOrderItems(data);
    }
  };

  const handleOpenDetails = (order: Order) => {
    setSelectedOrder(order);
    fetchOrderDetails(order.id);
  };

  const handleStatusChange = async (orderId: string, newStatus: string) => {
    const { error } = await supabase
      .from('orders')
      .update({ status: newStatus })
      .eq('id', orderId);

    if (!error) {
      fetchOrders();
      if (selectedOrder && selectedOrder.id === orderId) {
        setSelectedOrder({ ...selectedOrder, status: newStatus });
      }
    } else {
      alert('Error al actualizar estado: ' + error.message);
    }
  };

  const getStatusBadge = (status: string) => {
    const badges: Record<string, string> = {
      pending: 'bg-yellow-100 text-yellow-800',
      paid: 'bg-blue-100 text-blue-800',
      processing: 'bg-purple-100 text-purple-800',
      shipped: 'bg-indigo-100 text-indigo-800',
      delivered: 'bg-green-100 text-green-800',
      cancelled: 'bg-red-100 text-red-800',
    };
    const labels: Record<string, string> = {
      pending: 'Pendiente',
      paid: 'Pagado',
      processing: 'Procesando',
      shipped: 'Enviado',
      delivered: 'Entregado',
      cancelled: 'Cancelado',
    };
    return (
      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${badges[status] || 'bg-gray-100 text-gray-800'}`}>
        {labels[status] || status}
      </span>
    );
  };

  const filteredOrders = orders.filter(o =>
    o.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (o.delivery_address && o.delivery_address.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Despachos y Pedidos</h1>
      </div>

      <div className="flex items-center space-x-4 bg-white p-4 rounded-lg shadow-sm border border-gray-200">
        <Search className="w-5 h-5 text-gray-400" />
        <input
          type="text"
          placeholder="Buscar pedidos por ID o dirección..."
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
                  Pedido
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Cliente
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Dirección
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Estado
                </th>
                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-4 text-center text-sm text-gray-500">Cargando...</td>
                </tr>
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-4 text-center text-sm text-gray-500">No hay pedidos encontrados.</td>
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
                      <div className="text-sm text-gray-500">{order.buyer?.phone || '-'}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900 truncate max-w-xs">{order.delivery_address || 'No especificada'}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getStatusBadge(order.status)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button
                        onClick={() => handleOpenDetails(order)}
                        className="text-blue-600 hover:text-blue-900 flex items-center justify-end w-full"
                      >
                        <Eye className="w-4 h-4 mr-1" />
                        Ver Detalles
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
          <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" aria-hidden="true" onClick={() => setSelectedOrder(null)}></div>
            <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
            <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-2xl sm:w-full">
              <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-lg leading-6 font-medium text-gray-900" id="modal-title">
                      Detalle de Pedido #{selectedOrder.id.split('-')[0]}
                    </h3>
                    <p className="mt-1 text-sm text-gray-500">
                      Realizado el {new Date(selectedOrder.created_at).toLocaleString()}
                    </p>
                  </div>
                  <div>{getStatusBadge(selectedOrder.status)}</div>
                </div>

                <div className="mt-6 border-t border-gray-200 pt-4">
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div>
                      <h4 className="text-sm font-medium text-gray-500 uppercase">Información del Cliente</h4>
                      <p className="mt-1 text-sm text-gray-900">{selectedOrder.buyer?.name}</p>
                      <p className="text-sm text-gray-500">{selectedOrder.buyer?.email}</p>
                      <p className="text-sm text-gray-500">{selectedOrder.buyer?.phone}</p>
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-gray-500 uppercase">Dirección de Entrega</h4>
                      <p className="mt-1 text-sm text-gray-900">{selectedOrder.delivery_address || 'No especificada'}</p>
                    </div>
                  </div>

                  <h4 className="text-sm font-medium text-gray-500 uppercase mb-2">Productos a Despachar</h4>
                  <div className="bg-gray-50 rounded-md p-4">
                    <ul className="divide-y divide-gray-200">
                      {orderItems.length === 0 ? (
                        <li className="py-2 text-sm text-gray-500">Cargando productos...</li>
                      ) : (
                        orderItems.map((item) => (
                          <li key={item.id} className="py-3 flex justify-between">
                            <div className="flex items-center">
                              <PackageIcon className="h-5 w-5 text-gray-400 mr-3" />
                              <div>
                                <p className="text-sm font-medium text-gray-900">{item.product?.name}</p>
                                <p className="text-xs text-gray-500">Cantidad: {item.quantity} {item.product?.unit_measure}</p>
                              </div>
                            </div>
                          </li>
                        ))
                      )}
                    </ul>
                  </div>

                  <div className="mt-6">
                    <h4 className="text-sm font-medium text-gray-500 uppercase mb-2">Gestionar Despacho</h4>
                    <div className="flex space-x-2">
                      <select
                        className="block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md"
                        value={selectedOrder.status}
                        onChange={(e) => handleStatusChange(selectedOrder.id, e.target.value)}
                      >
                        <option value="pending">Pendiente</option>
                        <option value="processing">Procesando</option>
                        <option value="shipped">Enviado</option>
                        <option value="delivered">Entregado</option>
                        <option value="cancelled">Cancelado</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
              <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                <button type="button" onClick={() => setSelectedOrder(null)} className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:mt-0 sm:w-auto sm:text-sm">
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Temporary icon component since we only imported a few from lucide-react at the top
function PackageIcon(props: any) {
  return (
    <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m7.5 4.27 9 5.15" />
      <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
      <path d="m3.3 7 8.7 5 8.7-5" />
      <path d="M12 22V12" />
    </svg>
  );
}
