import React, { useEffect, useState } from 'react';
import { api } from '../../api/client';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { AlertTriangle, CheckCircle, CreditCard, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';

export const AdminPayments: React.FC = () => {
  const [data, setData] = useState<any>({ summary: { total_records: 0, reconciled: 0, mismatches: 0 }, records: [] });
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      setData(await api.payments());
    } catch (error: any) {
      toast.error(error?.message || 'Unable to load payment reconciliation');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl mb-2">Payment Tracking</h1>
          <p className="text-gray-600">Reconcile Yoco payment records against orders and review mismatches.</p>
        </div>
        <Button variant="outline" onClick={load} disabled={loading}><RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />Refresh</Button>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <Card><CardContent className="p-5 flex items-center gap-4"><CreditCard className="h-8 w-8 text-gray-500" /><div><p className="text-sm text-gray-500">Records</p><p className="text-2xl">{data.summary.total_records}</p></div></CardContent></Card>
        <Card><CardContent className="p-5 flex items-center gap-4"><CheckCircle className="h-8 w-8 text-green-600" /><div><p className="text-sm text-gray-500">Reconciled</p><p className="text-2xl">{data.summary.reconciled}</p></div></CardContent></Card>
        <Card className={data.summary.mismatches ? 'border-red-300' : ''}><CardContent className="p-5 flex items-center gap-4"><AlertTriangle className="h-8 w-8 text-red-600" /><div><p className="text-sm text-gray-500">Needs Review</p><p className="text-2xl">{data.summary.mismatches}</p></div></CardContent></Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Reconciliation Records</CardTitle></CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-center text-gray-500 py-8">Loading payments...</p>
          ) : data.records.length === 0 ? (
            <p className="text-center text-gray-500 py-8">No payment records available.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b text-left"><th className="py-3 pr-4">Yoco Reference</th><th className="py-3 pr-4">Order</th><th className="py-3 pr-4">Payment</th><th className="py-3 pr-4">Order Total</th><th className="py-3 pr-4">Status</th><th className="py-3">Review</th></tr></thead>
                <tbody>
                  {data.records.map((row: any, index: number) => (
                    <tr key={`${row.yoco_payment_id}-${index}`} className="border-b last:border-0 align-top">
                      <td className="py-4 pr-4 font-mono text-xs">{row.yoco_payment_id || '—'}</td>
                      <td className="py-4 pr-4">{row.order_id ? `#${row.order_id}` : 'No order'}</td>
                      <td className="py-4 pr-4">{row.payment_amount == null ? '—' : `R${Number(row.payment_amount).toFixed(2)}`}</td>
                      <td className="py-4 pr-4">{row.order_amount == null ? '—' : `R${Number(row.order_amount).toFixed(2)}`}</td>
                      <td className="py-4 pr-4"><Badge variant="outline">{row.payment_status || row.order_status || 'Unknown'}</Badge></td>
                      <td className="py-4">
                        {row.mismatch ? (
                          <div><Badge className="bg-red-600 mb-2">Mismatch</Badge><ul className="text-xs text-red-700 space-y-1">{row.issues.map((issue: string) => <li key={issue}>• {issue}</li>)}</ul></div>
                        ) : <Badge className="bg-green-600">Matched</Badge>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
