import React from 'react';
import { Link, useSearchParams } from 'react-router';
import { Button } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { CheckCircle } from 'lucide-react';

export const QuoteSuccessPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const quoteId = searchParams.get('quoteId');

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <Card className="max-w-md w-full">
        <CardContent className="p-8 text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="h-10 w-10 text-green-600" />
          </div>
          <h1 className="text-3xl mb-4">Quote Request Submitted!</h1>
          <p className="text-gray-600 mb-6">
            Thank you for your quote request. We've received your inquiry and will get back to you within 24 hours.
          </p>
          {quoteId && (
            <div className="bg-gray-100 p-4 rounded mb-6">
              <p className="text-sm text-gray-600">Your Quote ID</p>
              <p className="text-xl">{quoteId}</p>
            </div>
          )}
          <div className="space-y-2">
            <Link to="/products" className="block">
              <Button className="w-full bg-red-600 hover:bg-red-700">
                Continue Shopping
              </Button>
            </Link>
            <Link to="/" className="block">
              <Button variant="outline" className="w-full">
                Back to Home
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
