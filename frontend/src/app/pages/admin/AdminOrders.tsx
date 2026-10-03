import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../../contexts/AppContext';
import { api } from '../../api/client';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { toast } from 'sonner';
import { Eye, Package, RefreshCw } from 'lucide-react';

const backendColors: Record<string, string> = {
  Pending: 'bg-yellow-500',
  Paid: 'bg-green-500',
  Failed: 'bg-red-600',
  Shipped: 'bg-blue-500',
  'Out for Delivery': 'bg-purple-500',
  Ready: 'bg-purple-500',
  Delivered: 'bg-green-600',
  Collected: 'bg-green-600',
};

const localToLabel: Record<string, string> = {
  pending: 'Pending', paid: 'Paid', shipped: 'Shipped',
  'out-for-delivery': 'Out for Delivery', delivered: 'Delivered',
};

const transitions: Record<string, string[]> = {
  Pending: ['Paid'],
  Paid: ['Shipped'],
  Shipped: ['Out for Delivery', 'Ready'],
  'Out for Delivery': ['Delivered'],
  Ready: ['Collected'],
  Delivered: [],
  Collected: [],
  Failed: ['Pending'],
};

export const AdminOrders: React.FC = () => {
  const { orders: localOrders, updateOrderStatus } = useApp();
  const [remoteOrders, setRemoteOrders] = useState<any[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
  const [filterStatus, setFilterStatus] = useState('all');
  const [loading, setLoading] = useState(false);

  const loadRemoteOrders = async () => {
    setLoading(true);
    try {
      const result = await api.adminOrders();
      setRemoteOrders(result.orders || []);
    } catch (error: any) {
      toast.error(error?.message || 'Unable to load backend orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadRemoteOrders(); }, []);

  const allOrders = useMemo(() => {
    const remote = remoteOrders.map(order => ({
      source: 'api',
      id: String(order.order_id),
      status: order.status,
      customerName: order.customer_name || 'Customer',
      email: String(order.customer_contact || '').includes('@') ? order.customer_contact : '',
      phone: !String(order.customer_contact || '').includes('@') ? order.customer_contact : '',
      address: order.delivery_address || '',
      total: Number(order.total_amount),
      createdAt: order.created_at,
      isPaid: ['Paid', 'Shipped', 'Out for Delivery', 'Ready', 'Delivered', 'Collected'].includes(order.status),
      items: (order.OrderItems || []).map((item: any) => ({
        product: {
          id: String(item.Product?.product_id || item.product_id),
          name: item.Product?.name || 'Product',
          image: item.Product?.image_url || '',
          category: 'tools',
          price: Number(item.unit_price),
        },
        quantity: item.quantity,
      })),
    }));

    const local = localOrders.map(order => ({ ...order, source: 'local', status: localToLabel[order.status] || order.status }));
    return [...remote, ...local].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [remoteOrders, localOrders]);

  const filteredOrders = filterStatus === 'all' ? allOrders : allOrders.filter(order => order.status === filterStatus);

  const handleStatusChange = async (order: any, nextStatus: string) => {
    try {
      if (order.source === 'api') {
        await api.updateOrderStatus(order.id, nextStatus, 'Updated from admin order dashboard');
        await loadRemoteOrders();
      } else {
        const reverse: Record<string, any> = {
          Pending: 'pending', Paid: 'paid', Shipped: 'shipped',
          'Out for Delivery': 'out-for-delivery', Delivered: 'delivered',
        };
        updateOrderStatus(order.id, reverse[nextStatus] || order.status);
      }
      toast.success('Order status updated');
    } catch (error: any) {
      toast.error(error?.message || 'Unable to update order status');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl mb-2">Order Management</h1>
          <p className="text-gray-600">View and manage customer orders, including orders converted from quotes.</p>
        </div>
        <div className="flex gap-2">
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Orders</SelectItem>
              {['Pending', 'Paid', 'Shipped', 'Out for Delivery', 'Ready', 'Delivered', 'Collected'].map(status => <SelectItem key={status} value={status}>{status}</SelectItem>)}
            </SelectContent>
          </Select>
          <Button variant="outline" size="icon" onClick={loadRemoteOrders} title="Refresh backend orders"><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /></Button>
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <Card className="p-12 text-center"><Package className="h-16 w-16 mx-auto mb-4 text-gray-400" /><p className="text-xl text-gray-500">No orders found</p></Card>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map(order => (
            <Card key={`${order.source}-${order.id}`}>
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4 gap-4">
                  <div>
                    <h3 className="text-lg mb-1">Order {order.id}</h3>
                    <p className="text-sm text-gray-600">{new Date(order.createdAt).toLocaleString()}</p>
                  </div>
                  <div className="flex gap-2 items-center">
                    {order.source === 'api' && <Badge variant="outline">API</Badge>}
                    <Badge className={backendColors[order.status] || 'bg-gray-500'}>{order.status}</Badge>
                  </div>
                </div>

                <div className="grid md:grid-cols-4 gap-4 mb-4">
                  <div><p className="text-xs text-gray-600">Customer</p><p className="text-sm">{order.customerName}</p></div>
                  <div><p className="text-xs text-gray-600">Contact</p><p className="text-sm">{order.email || order.phone || '—'}</p></div>
                  <div><p className="text-xs text-gray-600">Payment</p><p className="text-sm">{order.isPaid ? 'Paid' : 'Pending'}</p></div>
                  <div><p className="text-xs text-gray-600">Total</p><p className="text-lg text-red-600">R{Number(order.total).toFixed(2)}</p></div>
                </div>

                <div className="mb-4">
                  <p className="text-xs text-gray-600 mb-2">Items ({order.items?.length || 0})</p>
                  <div className="space-y-2">
                    {(order.items || []).map((item: any, idx: number) => (
                      <div key={`${item.product.id}-${idx}`} className="flex items-center gap-3 text-sm">
                        {item.product.image ? <img src={item.product.image} alt={item.product.name} className="w-12 h-12 object-cover rounded" /> : <div className="w-12 h-12 bg-gray-100 rounded flex items-center justify-center"><Package className="h-4 w-4 text-gray-400" /></div>}
                        <span className="flex-1">{item.product.name}</span><span className="text-gray-600">Qty: {item.quantity}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="flex-1">
                    {order.source === 'api' ? (
                      transitions[order.status]?.length ? (
                        <Select onValueChange={(value) => handleStatusChange(order, value)}>
                          <SelectTrigger><SelectValue placeholder="Move to next status" /></SelectTrigger>
                          <SelectContent>{transitions[order.status].map(status => <SelectItem key={status} value={status}>{status}</SelectItem>)}</SelectContent>
                        </Select>
                      ) : <div className="h-10 px-3 flex items-center rounded-md border text-sm text-gray-500">Final status reached</div>
                    ) : (
                      <Select value={order.status} onValueChange={(value) => handleStatusChange(order, value)}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>{['Pending', 'Paid', 'Shipped', 'Out for Delivery', 'Delivered'].map(status => <SelectItem key={status} value={status}>{status}</SelectItem>)}</SelectContent>
                      </Select>
                    )}
                  </div>
                  <Button variant="outline" onClick={() => setSelectedOrder(order)}><Eye className="h-4 w-4 mr-2" />View Details</Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={!!selectedOrder} onOpenChange={(open) => !open && setSelectedOrder(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Order Details - {selectedOrder?.id}</DialogTitle></DialogHeader>
          {selectedOrder && (
            <div className="space-y-4">
              <Card><CardHeader><CardTitle>Customer Information</CardTitle></CardHeader><CardContent className="grid md:grid-cols-2 gap-4 text-sm"><div><p className="text-gray-600">Name</p><p>{selectedOrder.customerName}</p></div><div><p className="text-gray-600">Contact</p><p>{selectedOrder.email || selectedOrder.phone || '—'}</p></div>{selectedOrder.address && <div className="md:col-span-2"><p className="text-gray-600">Delivery Address</p><p>{selectedOrder.address}</p></div>}</CardContent></Card>
              <Card><CardHeader><CardTitle>Order Status</CardTitle></CardHeader><CardContent className="flex items-center justify-between"><Badge className={backendColors[selectedOrder.status] || 'bg-gray-500'}>{selectedOrder.status}</Badge><p className="text-xl text-red-600">R{Number(selectedOrder.total).toFixed(2)}</p></CardContent></Card>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
