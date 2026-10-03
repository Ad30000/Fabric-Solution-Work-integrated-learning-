import React, { useEffect, useState } from 'react';
import { api } from '../../api/client';
import { Card, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { toast } from 'sonner';
import { CheckCircle, DollarSign, FileText, Mail, MessageCircle, RefreshCw } from 'lucide-react';

const statusColors: Record<string, string> = {
  New: 'bg-yellow-500',
  Priced: 'bg-blue-500',
  Sent: 'bg-purple-500',
  Converted: 'bg-green-600',
};

function quoteItems(quote: any) {
  return quote.QuoteItems || quote.quote_items || [];
}

export const AdminQuotes: React.FC = () => {
  const [quotes, setQuotes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedQuote, setSelectedQuote] = useState<any | null>(null);
  const [quotePrice, setQuotePrice] = useState('');

  const loadQuotes = async () => {
    setLoading(true);
    try {
      const result = await api.adminQuotes();
      const sortedQuotes = [...(result.quotes || [])].sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
      setQuotes(sortedQuotes);
    } catch (error: any) {
      toast.error(error?.message || 'Unable to load quote requests');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadQuotes(); }, []);

  const openPriceDialog = (quote: any) => {
    setSelectedQuote(quote);
    const total = quoteItems(quote).reduce((sum: number, item: any) => {
      return sum + Number(item.Product?.price || 0) * Number(item.quantity || 0);
    }, 0);
    setQuotePrice(quote.admin_price ? String(quote.admin_price) : total.toFixed(2));
  };

  const handleSetPrice = async () => {
    if (!selectedQuote || !quotePrice || Number(quotePrice) <= 0) {
      toast.error('Please enter a valid quote price');
      return;
    }
    try {
      await api.priceQuote(selectedQuote.quote_id, Number(quotePrice));
      toast.success('Quote price saved');
      setSelectedQuote(null);
      setQuotePrice('');
      await loadQuotes();
    } catch (error: any) {
      toast.error(error?.message || 'Unable to save quote price');
    }
  };

  const buildMessage = (quote: any) => {
    const items = quoteItems(quote).map((item: any) => `- ${item.Product?.name || 'Product'} (Qty: ${item.quantity})`).join('\n');
    return [
      `Quote ${quote.quote_id} - KZN Fasteners & Fabrics`,
      '',
      `Hi ${quote.name},`,
      '',
      'Thank you for your quote request.',
      '',
      'Items:',
      items,
      '',
      quote.admin_price ? `Quoted Price: R${Number(quote.admin_price).toFixed(2)}` : 'Pricing is being finalised.',
      '',
      'Please contact us if you have any questions.',
    ].join('\n');
  };

  const markSent = async (quote: any) => {
    if (quote.status === 'Priced') {
      try {
        await api.markQuoteSent(quote.quote_id);
        await loadQuotes();
      } catch (error: any) {
        toast.error(error?.message || 'Unable to mark quote as sent');
      }
    }
  };

  const sendEmail = async (quote: any) => {
    const email = quote.email || (String(quote.contact).includes('@') ? quote.contact : '');
    if (!email) {
      toast.error('No customer email address is available for this quote');
      return;
    }
    const message = buildMessage(quote);
    window.location.href = `mailto:${email}?subject=${encodeURIComponent(`KZN Fasteners Quote ${quote.quote_id}`)}&body=${encodeURIComponent(message)}`;
    await markSent(quote);
  };

  const sendWhatsApp = async (quote: any) => {
    const rawPhone = quote.phone || (!String(quote.contact).includes('@') ? quote.contact : '');
    const phone = String(rawPhone || '').replace(/\D/g, '').replace(/^0/, '27');
    if (!phone) {
      toast.error('No customer phone number is available for this quote');
      return;
    }
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(buildMessage(quote))}`, '_blank', 'noopener,noreferrer');
    await markSent(quote);
  };

  const convertToOrder = async (quote: any) => {
    if (!window.confirm('Convert this quote to a live order?')) return;
    try {
      const result = await api.convertQuote(quote.quote_id);
      toast.success(`Quote converted to order ${result.order.order_id}`);
      await loadQuotes();
    } catch (error: any) {
      toast.error(error?.message || 'Unable to convert quote');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl mb-2">Quote Requests</h1>
          <p className="text-gray-600">Review requests, assign pricing and convert accepted quotes into orders.</p>
        </div>
        <Button variant="outline" onClick={loadQuotes} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </Button>
      </div>

      {loading ? (
        <Card className="p-12 text-center text-gray-500">Loading quote requests...</Card>
      ) : quotes.length === 0 ? (
        <Card className="p-12 text-center">
          <FileText className="h-16 w-16 mx-auto mb-4 text-gray-400" />
          <p className="text-xl text-gray-500">No quote requests</p>
        </Card>
      ) : (
        <div className="space-y-4">
          {quotes.map(quote => (
            <Card key={quote.quote_id}>
              <CardContent className="p-6">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-4">
                  <div>
                    <h3 className="text-lg mb-1">Quote #{quote.quote_id}</h3>
                    <p className="text-sm text-gray-600">{new Date(quote.created_at).toLocaleString()}</p>
                  </div>
                  <Badge className={statusColors[quote.status] || 'bg-gray-500'}>{quote.status}</Badge>
                </div>

                <div className="grid md:grid-cols-3 gap-4 mb-4">
                  <div><p className="text-xs text-gray-600">Customer</p><p className="text-sm">{quote.name}</p></div>
                  <div><p className="text-xs text-gray-600">Email</p><p className="text-sm break-all">{quote.email || 'Not supplied'}</p></div>
                  <div><p className="text-xs text-gray-600">Phone</p><p className="text-sm">{quote.phone || quote.contact || 'Not supplied'}</p></div>
                </div>

                {quote.message && (
                  <div className="mb-4">
                    <p className="text-xs text-gray-600 mb-1">Message</p>
                    <p className="text-sm bg-gray-50 p-3 rounded">{quote.message}</p>
                  </div>
                )}

                <div className="mb-4">
                  <p className="text-xs text-gray-600 mb-2">Items ({quoteItems(quote).length})</p>
                  <div className="space-y-2">
                    {quoteItems(quote).map((item: any) => (
                      <div key={item.quote_item_id} className="flex items-center gap-3 text-sm border-b pb-2 last:border-0">
                        <span className="flex-1">{item.Product?.name || `Product ${item.product_id}`}</span>
                        <span className="text-gray-600">Qty: {item.quantity}</span>
                        <span>R{(Number(item.Product?.price || 0) * Number(item.quantity)).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {quote.admin_price && (
                  <div className="mb-4 rounded-lg bg-red-50 p-4">
                    <p className="text-xs text-gray-600">Quoted Price</p>
                    <p className="text-2xl text-red-600">R{Number(quote.admin_price).toFixed(2)}</p>
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  {quote.status !== 'Converted' && (
                    <Button className="bg-blue-600 hover:bg-blue-700" onClick={() => openPriceDialog(quote)}>
                      <DollarSign className="h-4 w-4 mr-2" /> {quote.admin_price ? 'Update Price' : 'Set Quote Price'}
                    </Button>
                  )}
                  {quote.admin_price && quote.status !== 'Converted' && (
                    <>
                      <Button variant="outline" onClick={() => sendEmail(quote)}><Mail className="h-4 w-4 mr-2" />Email</Button>
                      <Button className="bg-green-600 hover:bg-green-700" onClick={() => sendWhatsApp(quote)}><MessageCircle className="h-4 w-4 mr-2" />WhatsApp</Button>
                      <Button className="bg-black hover:bg-gray-800" onClick={() => convertToOrder(quote)}><CheckCircle className="h-4 w-4 mr-2" />Convert to Order</Button>
                    </>
                  )}
                  {quote.status === 'Converted' && quote.ConvertedOrder && (
                    <Badge variant="outline" className="px-3 py-2">Order #{quote.ConvertedOrder.order_id}</Badge>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={!!selectedQuote} onOpenChange={(open) => !open && setSelectedQuote(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Set Quote Price - #{selectedQuote?.quote_id}</DialogTitle></DialogHeader>
          {selectedQuote && (
            <div className="space-y-4">
              <div className="bg-gray-50 p-4 rounded space-y-2">
                {quoteItems(selectedQuote).map((item: any) => (
                  <div key={item.quote_item_id} className="flex justify-between text-sm">
                    <span>{item.Product?.name || 'Product'} x{item.quantity}</span>
                    <span>R{(Number(item.Product?.price || 0) * Number(item.quantity)).toFixed(2)}</span>
                  </div>
                ))}
              </div>
              <div>
                <Label htmlFor="quotePrice">Quote Price (R)</Label>
                <Input id="quotePrice" type="number" min="0.01" step="0.01" value={quotePrice} onChange={(e) => setQuotePrice(e.target.value)} />
                <p className="text-xs text-gray-500 mt-1">Adjust this amount for bulk pricing or special requirements.</p>
              </div>
              <div className="flex gap-2">
                <Button onClick={handleSetPrice} className="flex-1 bg-blue-600 hover:bg-blue-700">Save Price</Button>
                <Button variant="outline" onClick={() => setSelectedQuote(null)}>Cancel</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
