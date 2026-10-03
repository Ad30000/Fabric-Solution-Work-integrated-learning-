import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { AdminQuotes } from '../AdminQuotes';
import { api } from '../../../api/client';

vi.mock('../../../api/client', () => ({
  api: {
    adminQuotes: vi.fn(),
    priceQuote: vi.fn(),
    markQuoteSent: vi.fn(),
    convertQuote: vi.fn(),
  },
}));

vi.mock('sonner', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
  },
}));

const mockedApi = vi.mocked(api);

function quote(overrides: Record<string, any> = {}) {
  return {
    quote_id: 1,
    name: 'Customer One',
    contact: '0821234567',
    email: 'customer@example.com',
    phone: '0821234567',
    message: 'Need a quote',
    status: 'Priced',
    admin_price: '250.00',
    created_at: '2026-10-01T08:00:00.000Z',
    QuoteItems: [
      {
        quote_item_id: 11,
        product_id: 5,
        quantity: 2,
        Product: { product_id: 5, name: 'Staple Box', price: '100.00' },
      },
    ],
    ...overrides,
  };
}

describe('AdminQuotes', () => {
  beforeEach(() => {
    mockedApi.adminQuotes.mockReset();
    mockedApi.priceQuote.mockReset();
    mockedApi.markQuoteSent.mockReset();
    mockedApi.convertQuote.mockReset();
    mockedApi.priceQuote.mockResolvedValue({} as any);
    mockedApi.markQuoteSent.mockResolvedValue({} as any);
    mockedApi.convertQuote.mockResolvedValue({ order: { order_id: 9001 } } as any);
  });

  test('renders incoming quotes newest first even if the API array is unsorted', async () => {
    mockedApi.adminQuotes.mockResolvedValue({
      quotes: [
        quote({ quote_id: 10, name: 'Older Customer', created_at: '2026-09-29T08:00:00.000Z' }),
        quote({ quote_id: 12, name: 'Newest Customer', created_at: '2026-10-03T08:00:00.000Z' }),
        quote({ quote_id: 11, name: 'Middle Customer', created_at: '2026-10-01T08:00:00.000Z' }),
      ],
    });

    render(<AdminQuotes />);

    await screen.findByText('Newest Customer');
    const quoteHeadings = screen.getAllByRole('heading', { level: 3 }).map((node) => node.textContent);
    expect(quoteHeadings).toEqual(['Quote #12', 'Quote #11', 'Quote #10']);
  });

  test('assigns a quote price from the pricing dialog', async () => {
    const user = userEvent.setup();
    mockedApi.adminQuotes.mockResolvedValue({
      quotes: [quote({ status: 'New', admin_price: null })],
    });

    render(<AdminQuotes />);
    await screen.findByText('Customer One');

    await user.click(screen.getByRole('button', { name: /set quote price/i }));
    const input = await screen.findByLabelText('Quote Price (R)');
    await user.clear(input);
    await user.type(input, '325.50');
    await user.click(screen.getByRole('button', { name: /save price/i }));

    await waitFor(() => {
      expect(mockedApi.priceQuote).toHaveBeenCalledWith(1, 325.5);
    });
  });

  test('opens the WhatsApp quote link and marks a priced quote as sent', async () => {
    const user = userEvent.setup();
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    mockedApi.adminQuotes.mockResolvedValue({ quotes: [quote()] });

    render(<AdminQuotes />);
    await screen.findByText('Customer One');
    await user.click(screen.getByRole('button', { name: /whatsapp/i }));

    await waitFor(() => expect(mockedApi.markQuoteSent).toHaveBeenCalledWith(1));
    expect(openSpy).toHaveBeenCalledTimes(1);
    const link = String(openSpy.mock.calls[0][0]);
    expect(link).toContain('https://wa.me/27821234567?text=');
    expect(decodeURIComponent(link)).toContain('Quote 1 - KZN Fasteners & Fabrics');
    expect(decodeURIComponent(link)).toContain('Quoted Price: R250.00');
  });

  test('clicking Email processes the email action and marks the quote as sent', async () => {
    const user = userEvent.setup();
    mockedApi.adminQuotes.mockResolvedValue({ quotes: [quote()] });

    render(<AdminQuotes />);
    await screen.findByText('Customer One');

    // jsdom does not launch external mail clients. The observable component behaviour
    // after the mailto action is that a priced quote is marked as sent.
    await user.click(screen.getByRole('button', { name: /^email$/i }));

    await waitFor(() => expect(mockedApi.markQuoteSent).toHaveBeenCalledWith(1));
  });

  test('converts a priced quote into a live order after confirmation', async () => {
    const user = userEvent.setup();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    mockedApi.adminQuotes.mockResolvedValue({ quotes: [quote()] });

    render(<AdminQuotes />);
    await screen.findByText('Customer One');
    const quoteCard = screen.getByText('Customer One').closest('[data-slot="card"]') || document.body;
    await user.click(within(quoteCard as HTMLElement).getByRole('button', { name: /convert to order/i }));

    await waitFor(() => expect(mockedApi.convertQuote).toHaveBeenCalledWith(1));
  });
});
