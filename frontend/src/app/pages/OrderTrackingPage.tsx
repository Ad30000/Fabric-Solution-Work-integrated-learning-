import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams, Link } from 'react-router';
import { useApp } from '../contexts/AppContext';
import { api } from '../api/client';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import { CheckCircle, Package, Truck, Home, Clock, Search } from 'lucide-react';
import { toast } from 'sonner';

const steps = [
  { label: 'Pending', icon: Clock, color: 'bg-yellow-500' },
  { label: 'Paid', icon: CheckCircle, color: 'bg-green-500' },
  { label: 'Shipped', icon: Package, color: 'bg-blue-500' },
  { label: 'Out for Delivery / Ready', icon: Truck, color: 'bg-purple-500' },
  { label: 'Delivered / Collected', icon: Home, color: 'bg-green-600' },
];

const localStatusStage: Record<string, number> = {
  pending: 0,
  paid: 1,
  shipped: 2,
  'out-for-delivery': 3,
  delivered: 4,
};

const WHATSAPP_NUMBER = import.meta.env.VITE_WHATSAPP_NUMBER || '27123456789';

export const OrderTrackingPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { orders, markOrderPaid } = useApp();
  const [searchOrderId, setSearchOrderId] = useState(searchParams.get('orderId') || '');
  const [result, setResult] = useState<any>(null);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);

  const urlOrderId = searchParams.get('orderId');
  const paymentSuccess = searchParams.get('success') === 'true';

  useEffect(() => {
    if (urlOrderId && paymentSuccess && urlOrderId.startsWith('ORD-')) {
      markOrderPaid(urlOrderId);
    }
  }, [urlOrderId, paymentSuccess, markOrderPaid]);

  const findOrder = async (orderId: string) => {
    const id = orderId.trim();
    if (!id) return;
    setLoading(true);
    setSearched(true);

    const localOrder = orders.find(order => order.id.toLowerCase() === id.toLowerCase());
    if (localOrder) {
      setResult({ source: 'local', order: localOrder, stage: localStatusStage[localOrder.status] ?? 0 });
      setLoading(false);
      return;
    }

    try {
      const tracked = await api.trackOrder(id);
      setResult({ source: 'api', order: tracked, stage: Number(tracked.current_stage || 0) });
    } catch (error: any) {
      setResult(null);
      toast.error(error?.message || 'Order not found');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (urlOrderId) findOrder(urlOrderId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlOrderId]);

  const view = useMemo(() => {
    if (!result) return null;
    if (result.source === 'local') {
      const order = result.order;
      return {
        id: order.id,
        createdAt: order.createdAt,
        status: steps[result.stage]?.label || order.status,
        stage: result.stage,
        customerName: order.customerName,
        contact: `${order.email}${order.phone ? ` · ${order.phone}` : ''}`,
        address: order.address,
        total: order.total,
        isPaid: order.isPaid,
        items: order.items.map((item: any) => ({
          id: item.product.id,
          name: item.product.name,
          image: item.product.image,
          quantity: item.quantity,
          price: (item.product.onSale && item.product.salePrice ? item.product.salePrice : item.product.price) * item.quantity,
        })),
        history: [],
      };
    }

    const order = result.order;
    return {
      id: String(order.order_id),
      createdAt: order.created_at,
      status: order.status,
      stage: result.stage,
      customerName: order.customer_name || 'Customer',
      contact: order.customer_contact || 'Not supplied',
      address: order.delivery_address || '',
      total: Number(order.total_amount || 0),
      isPaid: result.stage >= 1,
      items: (order.items || []).map((item: any) => ({
        id: item.item_id,
        name: item.product?.name || 'Product',
        image: item.product?.image_url || '',
        quantity: item.quantity,
        price: Number(item.unit_price) * Number(item.quantity),
      })),
      history: order.history || [],
    };
  }, [result]);

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl mb-8">Track Your Order</h1>

        {urlOrderId && paymentSuccess && (
          <Card className="mb-8 bg-green-50 border-green-200">
            <CardContent className="p-6 flex items-center gap-3">
              <CheckCircle className="h-8 w-8 text-green-600" />
              <div>
                <h3 className="text-xl text-green-800">Payment Successful!</h3>
                <p className="text-green-700">Your order has been confirmed. Order ID: {urlOrderId}</p>
              </div>
            </CardContent>
          </Card>
        )}

        {urlOrderId && searchParams.get('success') === 'false' && (
          <Card className="mb-8 bg-red-50 border-red-200">
            <CardContent className="p-6">
              <h3 className="text-xl text-red-800">Payment Failed</h3>
              <p className="text-red-700">Your payment could not be processed. Order ID: {urlOrderId}</p>
            </CardContent>
          </Card>
        )}

        <Card className="mb-8">
          <CardHeader><CardTitle>Find Your Order</CardTitle></CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <Label htmlFor="orderId">Order ID</Label>
                <Input id="orderId" placeholder="Enter your order ID" value={searchOrderId} onChange={(e) => setSearchOrderId(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && findOrder(searchOrderId)} />
              </div>
              <div className="flex items-end">
                <Button onClick={() => findOrder(searchOrderId)} disabled={loading} className="w-full sm:w-auto">
                  <Search className="mr-2 h-4 w-4" />
                  {loading ? 'Searching...' : 'Search'}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {view ? (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-start gap-4">
                  <div>
                    <CardTitle>Order {view.id}</CardTitle>
                    <p className="text-sm text-gray-500 mt-1">Placed on {new Date(view.createdAt).toLocaleDateString()}</p>
                  </div>
                  <Badge className="bg-red-600">{view.status}</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <h3 className="text-lg mb-5">Order Status</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
                    {steps.map((step, index) => {
                      const Icon = step.icon;
                      const complete = index <= view.stage;
                      const active = index === view.stage;
                      return (
                        <div key={step.label} className="text-center">
                          <div className={`mx-auto w-11 h-11 rounded-full flex items-center justify-center ${complete ? step.color : 'bg-gray-200'} ${active ? 'ring-4 ring-red-100' : ''}`}>
                            <Icon className={`h-5 w-5 ${complete ? 'text-white' : 'text-gray-400'}`} />
                          </div>
                          <p className={`text-xs mt-2 ${complete ? 'text-gray-900' : 'text-gray-400'}`}>{step.label}</p>
                          {active && <p className="text-[11px] text-red-600 mt-1">Current stage</p>}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {view.history.length > 0 && (
                  <div className="border-t pt-6">
                    <h3 className="text-lg mb-3">Status History</h3>
                    <div className="space-y-3">
                      {view.history.map((entry: any) => (
                        <div key={entry.history_id || `${entry.status}-${entry.changed_at}`} className="flex items-start justify-between gap-4 text-sm border-b pb-3 last:border-0">
                          <div>
                            <p className="font-medium">{entry.status}</p>
                            {entry.note && <p className="text-gray-500">{entry.note}</p>}
                          </div>
                          <p className="text-gray-500 whitespace-nowrap">{new Date(entry.changed_at).toLocaleString()}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="border-t pt-6">
                  <h3 className="text-lg mb-3">Customer Information</h3>
                  <div className="grid md:grid-cols-2 gap-4 text-sm">
                    <div><p className="text-gray-600">Name</p><p>{view.customerName}</p></div>
                    <div><p className="text-gray-600">Contact</p><p>{view.contact}</p></div>
                    <div><p className="text-gray-600">Payment Status</p><p>{view.isPaid ? '✓ Paid' : 'Pending Payment'}</p></div>
                    {view.address && <div><p className="text-gray-600">Delivery Address</p><p>{view.address}</p></div>}
                  </div>
                </div>

                {view.items.length > 0 && (
                  <div className="border-t pt-6">
                    <h3 className="text-lg mb-3">Order Items</h3>
                    <div className="space-y-3">
                      {view.items.map((item: any) => (
                        <div key={item.id} className="flex gap-4 pb-3 border-b last:border-0">
                          {item.image ? <img src={item.image} alt={item.name} className="w-16 h-16 object-cover rounded" /> : <div className="w-16 h-16 bg-gray-100 rounded flex items-center justify-center"><Package className="h-5 w-5 text-gray-400" /></div>}
                          <div className="flex-1"><p>{item.name}</p><p className="text-sm text-gray-600">Quantity: {item.quantity}</p></div>
                          <p>R{Number(item.price).toFixed(2)}</p>
                        </div>
                      ))}
                    </div>
                    <div className="flex justify-between text-xl mt-4 pt-4 border-t"><span>Total</span><span className="text-red-600">R{view.total.toFixed(2)}</span></div>
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="flex flex-col sm:flex-row gap-4">
              <Link to="/products" className="flex-1"><Button className="w-full" variant="outline">Continue Shopping</Button></Link>
              <Button className="flex-1 bg-green-600 hover:bg-green-700" onClick={() => window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(`Hello, I need help with order ${view.id}`)}`, '_blank', 'noopener,noreferrer')}>Contact Support</Button>
            </div>
          </div>
        ) : searched && !loading ? (
          <Card className="p-8 text-center">
            <p className="text-xl text-gray-500">Order not found</p>
            <p className="text-gray-400 mt-2">Please check your order ID and try again</p>
          </Card>
        ) : null}
      </div>
    </div>
  );
};
