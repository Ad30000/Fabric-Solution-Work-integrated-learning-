import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { QuoteRequestPage } from '../QuoteRequestPage';
import { api } from '../../api/client';
import { useApp } from '../../contexts/AppContext';

vi.mock('../../api/client', () => ({
  api: {
    createQuote: vi.fn(),
  },
}));

vi.mock('../../contexts/AppContext', () => ({
  useApp: vi.fn(),
}));

vi.mock('sonner', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
    warning: vi.fn(),
  },
}));

const mockedApi = vi.mocked(api);
const mockedUseApp = vi.mocked(useApp);

describe('QuoteRequestPage', () => {
  const clearCart = vi.fn();
  const createQuoteRequest = vi.fn();
  const cart = [
    {
      product: {
        id: '12',
        name: 'Heavy Duty Staples',
        price: 85,
        description: 'Staples',
        category: 'staples',
        image: '/staples.jpg',
        stock: 20,
      },
      quantity: 3,
    },
  ];

  beforeEach(() => {
    clearCart.mockReset();
    createQuoteRequest.mockReset();
    mockedUseApp.mockReturnValue({
      cart,
      createQuoteRequest,
      clearCart,
    } as any);
    mockedApi.createQuote.mockResolvedValue({
      message: 'created',
      quote: { quote_id: 450 },
    } as any);
  });

  test('captures customer state and catalogue selection and creates a pre-filled WhatsApp link', async () => {
    const user = userEvent.setup();
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);

    render(
      <MemoryRouter>
        <QuoteRequestPage />
      </MemoryRouter>
    );

    expect(screen.getByText('Heavy Duty Staples')).toBeInTheDocument();
    expect(screen.getByText('Quantity: 3')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Full Name *'), 'Thandi Customer');
    await user.type(screen.getByLabelText('Email Address *'), 'thandi@example.com');
    await user.type(screen.getByLabelText('Phone Number *'), '082 555 0199');
    await user.type(
      screen.getByLabelText('Additional Message (Optional)'),
      'Please quote for delivery to Durban.'
    );
    await user.click(screen.getByRole('button', { name: /send quote via whatsapp/i }));

    await waitFor(() => {
      expect(mockedApi.createQuote).toHaveBeenCalledWith({
        name: 'Thandi Customer',
        contact: '082 555 0199',
        email: 'thandi@example.com',
        phone: '082 555 0199',
        message: 'Please quote for delivery to Durban.',
        submission_channel: 'WhatsApp',
        items: [{ product_id: 12, quantity: 3 }],
      });
    });

    expect(openSpy).toHaveBeenCalledTimes(1);
    const [deepLink, target, features] = openSpy.mock.calls[0];
    expect(target).toBe('_blank');
    expect(features).toBe('noopener,noreferrer');

    const url = new URL(String(deepLink));
    expect(url.origin).toBe('https://wa.me');
    expect(url.pathname).toBe('/27123456789');
    const text = url.searchParams.get('text') || '';
    expect(text).toContain("Hello, I'd like to request a quote:");
    expect(text).toContain('Customer: Thandi Customer');
    expect(text).toContain('Phone: 082 555 0199');
    expect(text).toContain('Email: thandi@example.com');
    expect(text).toContain('- Heavy Duty Staples (Qty: 3)');
    expect(text).toContain('Message: Please quote for delivery to Durban.');
    expect(text).toContain('Quote ID: 450');
    expect(clearCart).toHaveBeenCalledTimes(1);
  });

  test('allows the WhatsApp path to omit email while preserving the optional message state', async () => {
    const user = userEvent.setup();
    vi.spyOn(window, 'open').mockImplementation(() => null);

    render(
      <MemoryRouter>
        <QuoteRequestPage />
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText('Full Name *'), 'Sipho Buyer');
    await user.type(screen.getByLabelText('Phone Number *'), '0712345678');
    await user.type(screen.getByLabelText('Additional Message (Optional)'), 'Bulk order');
    await user.click(screen.getByRole('button', { name: /send quote via whatsapp/i }));

    await waitFor(() => {
      expect(mockedApi.createQuote).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Sipho Buyer',
          phone: '0712345678',
          email: null,
          message: 'Bulk order',
          items: [{ product_id: 12, quantity: 3 }],
        })
      );
    });
  });
});
