import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { useApp } from '../contexts/AppContext';
import { api } from '../api/client';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { MessageSquare, Send } from 'lucide-react';
import { toast } from 'sonner';

const WHATSAPP_NUMBER = import.meta.env.VITE_WHATSAPP_NUMBER || '27123456789';

export const QuoteRequestPage: React.FC = () => {
  const { cart, createQuoteRequest, clearCart } = useApp();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    customerName: '',
    email: '',
    phone: '',
    message: ''
  });
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const validate = (requireEmail = true) => {
    if (!formData.customerName || !formData.phone || (requireEmail && !formData.email)) {
      toast.error(requireEmail ? 'Please fill in all required fields' : 'Please enter your name and phone number');
      return false;
    }
    if (cart.length === 0) {
      toast.error('Please add items to your cart first');
      return false;
    }
    return true;
  };

  const submitToApi = async (channel: 'Website' | 'WhatsApp') => {
    return api.createQuote({
      name: formData.customerName,
      contact: formData.phone || formData.email,
      email: formData.email || null,
      phone: formData.phone || null,
      message: formData.message,
      submission_channel: channel,
      items: cart.map(item => ({
        product_id: Number(item.product.id),
        quantity: item.quantity,
      })),
    });
  };

  const createLocalFallback = () => createQuoteRequest({
    ...formData,
    email: formData.email || 'via-whatsapp@placeholder.com',
    items: cart,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate(true)) return;

    setSubmitting(true);
    try {
      const result = await submitToApi('Website');
      toast.success('Quote request submitted successfully!');
      clearCart();
      navigate(`/quote-success?quoteId=${result.quote.quote_id}`);
    } catch {
      const quote = createLocalFallback();
      toast.warning('Backend unavailable — quote saved locally for this demo.');
      clearCart();
      navigate(`/quote-success?quoteId=${quote.id}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleWhatsAppQuote = async () => {
    if (!validate(false)) return;

    setSubmitting(true);
    let quoteId: string | number;
    try {
      const result = await submitToApi('WhatsApp');
      quoteId = result.quote.quote_id;
    } catch {
      quoteId = createLocalFallback().id;
      toast.warning('Backend unavailable — quote saved locally for this demo.');
    }

    const itemsList = cart.map(item => `- ${item.product.name} (Qty: ${item.quantity})`).join('\n');
    const message = [
      "Hello, I'd like to request a quote:",
      '',
      `Customer: ${formData.customerName}`,
      `Phone: ${formData.phone}`,
      `Email: ${formData.email || 'Not supplied'}`,
      '',
      'Items:',
      itemsList,
      '',
      `Message: ${formData.message || 'N/A'}`,
      '',
      `Quote ID: ${quoteId}`,
    ].join('\n');

    clearCart();
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
    toast.success('Opening WhatsApp with your quote details...');
    setSubmitting(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-4xl mb-8">Request a Quote</h1>

        <div className="grid md:grid-cols-3 gap-8">
          <form onSubmit={handleSubmit} className="md:col-span-2 space-y-6">
            <Card>
              <CardHeader><CardTitle>Your Information</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="customerName">Full Name *</Label>
                  <Input id="customerName" name="customerName" value={formData.customerName} onChange={handleChange} placeholder="John Doe" required />
                </div>
                <div>
                  <Label htmlFor="email">Email Address *</Label>
                  <Input id="email" name="email" type="email" value={formData.email} onChange={handleChange} placeholder="john@example.com" required />
                </div>
                <div>
                  <Label htmlFor="phone">Phone Number *</Label>
                  <Input id="phone" name="phone" type="tel" value={formData.phone} onChange={handleChange} placeholder="+27 12 345 6789" required />
                </div>
                <div>
                  <Label htmlFor="message">Additional Message (Optional)</Label>
                  <Textarea id="message" name="message" value={formData.message} onChange={handleChange} placeholder="Any special requirements or questions..." rows={4} />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>Submit Your Quote Request</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-gray-600">Submit your quote request and we'll get back to you with pricing within 24 hours.</p>
                <Button type="submit" size="lg" disabled={submitting} className="w-full bg-black hover:bg-gray-800">
                  <MessageSquare className="mr-2 h-5 w-5" />
                  {submitting ? 'Submitting...' : 'Submit Quote Request'}
                </Button>
                <div className="relative">
                  <div className="absolute inset-0 flex items-center"><span className="w-full border-t" /></div>
                  <div className="relative flex justify-center text-xs uppercase"><span className="bg-white px-2 text-gray-500">Or</span></div>
                </div>
                <Button type="button" size="lg" disabled={submitting} className="w-full bg-green-600 hover:bg-green-700" onClick={handleWhatsAppQuote}>
                  <Send className="mr-2 h-5 w-5" />
                  Send Quote via WhatsApp
                </Button>
              </CardContent>
            </Card>
          </form>

          <div>
            <Card className="sticky top-24">
              <CardHeader><CardTitle>Items for Quote</CardTitle></CardHeader>
              <CardContent>
                {cart.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-gray-500 mb-4">No items in cart</p>
                    <Button variant="outline" onClick={() => navigate('/products')}>Browse Products</Button>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {cart.map(item => (
                      <div key={item.product.id} className="flex gap-3 pb-3 border-b last:border-0">
                        <img src={item.product.image} alt={item.product.name} className="w-16 h-16 object-cover rounded" />
                        <div className="flex-1">
                          <p className="text-sm line-clamp-2">{item.product.name}</p>
                          <p className="text-xs text-gray-600">Quantity: {item.quantity}</p>
                        </div>
                      </div>
                    ))}
                    <div className="pt-3 border-t">
                      <p className="text-sm text-gray-600">Total Items: {cart.reduce((sum, item) => sum + item.quantity, 0)}</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};
