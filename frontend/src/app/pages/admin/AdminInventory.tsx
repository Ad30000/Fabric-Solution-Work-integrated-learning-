import React, { useEffect, useState } from 'react';
import { api } from '../../api/client';
import { useApp } from '../../contexts/AppContext';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { AlertTriangle, History, Package, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';

export const AdminInventory: React.FC = () => {
  const { refreshProducts } = useApp();
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<any | null>(null);
  const [quantity, setQuantity] = useState('');
  const [reason, setReason] = useState('');
  const [auditProduct, setAuditProduct] = useState<any | null>(null);
  const [audit, setAudit] = useState<any[]>([]);

  const loadInventory = async () => {
    setLoading(true);
    try {
      const result = await api.inventory();
      setProducts(result.products || []);
    } catch (error: any) {
      toast.error(error?.message || 'Unable to load inventory');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadInventory(); }, []);

  const openAdjust = (product: any) => {
    setSelected(product);
    setQuantity(String(product.stock_quantity));
    setReason('');
  };

  const saveAdjustment = async () => {
    const next = Number(quantity);
    if (!Number.isInteger(next) || next < 0) {
      toast.error('Stock quantity must be a whole number of 0 or more');
      return;
    }
    if (reason.trim().length < 3) {
      toast.error('Please enter a reason for the stock adjustment');
      return;
    }
    try {
      await api.adjustInventory(selected.product_id, next, reason.trim());
      toast.success('Stock level updated and audit entry recorded');
      setSelected(null);
      await loadInventory();
      await refreshProducts();
    } catch (error: any) {
      toast.error(error?.message || 'Unable to update stock');
    }
  };

  const showAudit = async (product: any) => {
    setAuditProduct(product);
    try {
      const result = await api.inventoryAudit(product.product_id);
      setAudit(result.adjustments || []);
    } catch (error: any) {
      setAudit([]);
      toast.error(error?.message || 'Unable to load inventory history');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl mb-2">Inventory Management</h1>
          <p className="text-gray-600">View stock levels and record manual stock corrections.</p>
        </div>
        <Button variant="outline" onClick={loadInventory} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </Button>
      </div>

      {loading ? (
        <Card className="p-12 text-center text-gray-500">Loading inventory...</Card>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
          {products.map(product => {
            const zeroStock = Number(product.stock_quantity) === 0;
            return (
              <Card key={product.product_id} className={zeroStock ? 'border-red-300' : ''}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs uppercase text-gray-500">{product.Category?.name || 'Product'}</p>
                      <CardTitle className="text-lg mt-1">{product.name}</CardTitle>
                    </div>
                    {zeroStock ? (
                      <Badge className="bg-red-600"><AlertTriangle className="h-3 w-3 mr-1" />Out of Stock</Badge>
                    ) : Number(product.stock_quantity) < 10 ? (
                      <Badge className="bg-orange-500">Low Stock</Badge>
                    ) : (
                      <Badge className="bg-green-600">In Stock</Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-3 mb-5">
                    <div className="w-12 h-12 rounded-lg bg-gray-100 flex items-center justify-center"><Package className="h-6 w-6 text-gray-500" /></div>
                    <div><p className="text-sm text-gray-500">Current stock</p><p className="text-3xl">{product.stock_quantity}</p></div>
                  </div>
                  <div className="flex gap-2">
                    <Button className="flex-1 bg-red-600 hover:bg-red-700" onClick={() => openAdjust(product)}>Adjust Stock</Button>
                    <Button variant="outline" size="icon" onClick={() => showAudit(product)} title="View audit history"><History className="h-4 w-4" /></Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Adjust Stock - {selected?.name}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="stockQuantity">New Stock Quantity</Label>
              <Input id="stockQuantity" type="number" min="0" step="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="reason">Reason for Adjustment</Label>
              <Input id="reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. New shipment received" />
            </div>
            <div className="flex gap-2">
              <Button className="flex-1 bg-red-600 hover:bg-red-700" onClick={saveAdjustment}>Save Adjustment</Button>
              <Button variant="outline" onClick={() => setSelected(null)}>Cancel</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!auditProduct} onOpenChange={(open) => !open && setAuditProduct(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Inventory Audit - {auditProduct?.name}</DialogTitle></DialogHeader>
          {audit.length === 0 ? (
            <p className="text-gray-500 py-6 text-center">No manual adjustments recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {audit.map(entry => (
                <div key={entry.adjustment_id} className="border rounded-lg p-4">
                  <div className="flex justify-between gap-4">
                    <div>
                      <p className="font-medium">{entry.old_quantity} → {entry.new_quantity} <span className={Number(entry.change_amount) >= 0 ? 'text-green-600' : 'text-red-600'}>({Number(entry.change_amount) >= 0 ? '+' : ''}{entry.change_amount})</span></p>
                      <p className="text-sm text-gray-600">{entry.reason}</p>
                      <p className="text-xs text-gray-500 mt-1">Admin: {entry.Admin?.name || `#${entry.admin_id}`}</p>
                    </div>
                    <p className="text-xs text-gray-500 whitespace-nowrap">{new Date(entry.created_at).toLocaleString()}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
