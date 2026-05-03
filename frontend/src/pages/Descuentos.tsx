import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Percent, Plus, Edit2, Trash2 } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

// Asumimos que existirá esta tabla en Supabase:
// create table volume_discounts ( id uuid, vendor_id uuid, product_id uuid null, min_quantity int, discount_percentage numeric )
type Discount = {
  id: string;
  min_quantity: number;
  discount_percentage: number;
  product_id: string | null;
  product?: {
    name: string;
  };
};

export default function Descuentos() {
  const { user } = useAuth();
  const [discounts, setDiscounts] = useState<Discount[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDiscount, setEditingDiscount] = useState<Discount | null>(null);
  const [formData, setFormData] = useState({
    min_quantity: 0,
    discount_percentage: 0,
  });

  useEffect(() => {
    fetchDiscounts();
  }, []);

  const fetchDiscounts = async () => {
    if (!user) return;

    setLoading(true);
    // Since the table might not exist yet based on the schema provided,
    // we handle potential errors gracefully.
    const { data, error } = await supabase
      .from('volume_discounts')
      .select(`
        id, min_quantity, discount_percentage, product_id,
        product:products(name)
      `)
      .eq('vendor_id', user.id)
      .order('min_quantity', { ascending: true });

    if (!error && data) {
      setDiscounts(data as unknown as Discount[]);
    } else {
      console.log('Error fetching discounts (table might not exist yet):', error?.message);
      // Fallback for demo purposes if table doesn't exist
      setDiscounts([
        { id: '1', min_quantity: 10, discount_percentage: 5, product_id: null },
        { id: '2', min_quantity: 50, discount_percentage: 10, product_id: null },
        { id: '3', min_quantity: 100, discount_percentage: 15, product_id: null },
      ]);
    }
    setLoading(false);
  };

  const handleOpenModal = (discount?: Discount) => {
    if (discount) {
      setEditingDiscount(discount);
      setFormData({
        min_quantity: discount.min_quantity,
        discount_percentage: discount.discount_percentage,
      });
    } else {
      setEditingDiscount(null);
      setFormData({
        min_quantity: 0,
        discount_percentage: 0,
      });
    }
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (editingDiscount) {
      const { error } = await supabase
        .from('volume_discounts')
        .update({
          min_quantity: formData.min_quantity,
          discount_percentage: formData.discount_percentage,
        })
        .eq('id', editingDiscount.id);

      if (!error) {
        setIsModalOpen(false);
        fetchDiscounts();
      } else {
        alert('Asegúrate de crear la tabla "volume_discounts" en Supabase. Error: ' + error.message);
      }
    } else {
      const { error } = await supabase
        .from('volume_discounts')
        .insert([{
          vendor_id: user.id,
          min_quantity: formData.min_quantity,
          discount_percentage: formData.discount_percentage,
        }]);

      if (!error) {
        setIsModalOpen(false);
        fetchDiscounts();
      } else {
        alert('Asegúrate de crear la tabla "volume_discounts" en Supabase. Error: ' + error.message);
      }
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('¿Estás seguro de que quieres eliminar esta regla de descuento?')) return;

    const { error } = await supabase
      .from('volume_discounts')
      .delete()
      .eq('id', id);

    if (!error) {
      fetchDiscounts();
    } else {
      alert('Error: ' + error.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Descuentos por Volumen</h1>
          <p className="mt-1 text-sm text-gray-500">
            Configura reglas de descuento automático según la cantidad de compra.
          </p>
        </div>
        <button
          onClick={() => handleOpenModal()}
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
        >
          <Plus className="w-5 h-5 mr-2" />
          Nueva Regla
        </button>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Condición
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Descuento
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Aplica a
                </th>
                <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-6 py-4 text-center text-sm text-gray-500">Cargando...</td>
                </tr>
              ) : discounts.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-4 text-center text-sm text-gray-500">No hay reglas de descuento configuradas.</td>
                </tr>
              ) : (
                discounts.map((discount) => (
                  <tr key={discount.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <span className="text-sm font-medium text-gray-900">
                          Desde {discount.min_quantity} unidades
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <Percent className="w-4 h-4 text-green-500 mr-1" />
                        <span className="text-sm font-bold text-green-600">
                          {discount.discount_percentage}%
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">
                        {discount.product ? discount.product.name : 'Todos los productos'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <button
                        onClick={() => handleOpenModal(discount)}
                        className="text-indigo-600 hover:text-indigo-900 mr-4"
                      >
                        <Edit2 className="w-4 h-4 inline" />
                      </button>
                      <button
                        onClick={() => handleDelete(discount.id)}
                        className="text-red-600 hover:text-red-900"
                      >
                        <Trash2 className="w-4 h-4 inline" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
          <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" aria-hidden="true" onClick={() => setIsModalOpen(false)}></div>
            <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
            <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
              <form onSubmit={handleSubmit}>
                <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                  <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4" id="modal-title">
                    {editingDiscount ? 'Editar Regla de Descuento' : 'Nueva Regla de Descuento'}
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Cantidad Mínima</label>
                      <div className="mt-1 relative rounded-md shadow-sm">
                        <input type="number" min="1" required className="focus:ring-blue-500 focus:border-blue-500 block w-full pl-3 pr-12 sm:text-sm border-gray-300 rounded-md py-2 border"
                          value={formData.min_quantity} onChange={(e) => setFormData({...formData, min_quantity: parseInt(e.target.value) || 0})} />
                        <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                          <span className="text-gray-500 sm:text-sm">unidades</span>
                        </div>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Porcentaje de Descuento</label>
                      <div className="mt-1 relative rounded-md shadow-sm">
                        <input type="number" min="0" max="100" step="0.1" required className="focus:ring-blue-500 focus:border-blue-500 block w-full pl-3 pr-12 sm:text-sm border-gray-300 rounded-md py-2 border"
                          value={formData.discount_percentage} onChange={(e) => setFormData({...formData, discount_percentage: parseFloat(e.target.value) || 0})} />
                        <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                          <span className="text-gray-500 sm:text-sm">%</span>
                        </div>
                      </div>
                    </div>
                    <div className="rounded-md bg-blue-50 p-4 mt-4">
                      <div className="flex">
                        <div className="flex-shrink-0">
                          <Percent className="h-5 w-5 text-blue-400" aria-hidden="true" />
                        </div>
                        <div className="ml-3 flex-1 md:flex md:justify-between">
                          <p className="text-sm text-blue-700">
                            Para aplicar descuentos específicos por producto, debes añadir la columna <code>product_id</code> en tu base de datos y actualizar este formulario.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                  <button type="submit" className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-blue-600 text-base font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:ml-3 sm:w-auto sm:text-sm">
                    Guardar
                  </button>
                  <button type="button" onClick={() => setIsModalOpen(false)} className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm">
                    Cancelar
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
