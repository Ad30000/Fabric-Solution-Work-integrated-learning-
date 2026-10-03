const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:4000/api').replace(/\/$/, '');

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(data.message || `Request failed (${response.status})`, response.status);
  }
  return data as T;
}

async function getAdminToken() {
  const stored = localStorage.getItem('kzn_admin_token');
  if (stored) return stored;

  const result = await request<{ token: string }>('/auth/dev-admin-token', {
    method: 'POST',
    body: JSON.stringify({}),
  });
  localStorage.setItem('kzn_admin_token', result.token);
  return result.token;
}

async function adminRequest<T>(path: string, options: RequestInit = {}) {
  const token = await getAdminToken();
  try {
    return await request<T>(path, {
      ...options,
      headers: {
        ...(options.headers || {}),
        Authorization: `Bearer ${token}`,
      },
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      localStorage.removeItem('kzn_admin_token');
      const retryToken = await getAdminToken();
      return request<T>(path, {
        ...options,
        headers: {
          ...(options.headers || {}),
          Authorization: `Bearer ${retryToken}`,
        },
      });
    }
    throw error;
  }
}

export const api = {
  health: () => request<{ status: string; service: string }>('/health'),
  products: () => request<{ products: any[] }>('/products'),
  createQuote: (payload: any) => request<{ message: string; quote: any }>('/quotes', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),
  trackOrder: (id: string | number) => request<any>(`/orders/${encodeURIComponent(String(id))}/status`),
  adminQuotes: () => adminRequest<{ quotes: any[] }>('/admin/quotes'),
  priceQuote: (id: string | number, adminPrice: number) => adminRequest<any>(`/admin/quotes/${id}/price`, {
    method: 'PATCH',
    body: JSON.stringify({ admin_price: adminPrice }),
  }),
  markQuoteSent: (id: string | number) => adminRequest<any>(`/admin/quotes/${id}/sent`, {
    method: 'PATCH',
    body: JSON.stringify({}),
  }),
  convertQuote: (id: string | number) => adminRequest<any>(`/admin/quotes/${id}/convert`, {
    method: 'POST',
    body: JSON.stringify({}),
  }),
  adminOrders: () => adminRequest<{ orders: any[] }>('/admin/orders'),
  updateOrderStatus: (id: string | number, status: string, note = '') => adminRequest<any>(`/admin/orders/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status, note }),
  }),
  inventory: () => adminRequest<{ products: any[] }>('/admin/inventory'),
  adjustInventory: (productId: string | number, stockQuantity: number, reason: string) => adminRequest<any>(`/admin/inventory/${productId}`, {
    method: 'PATCH',
    body: JSON.stringify({ stock_quantity: stockQuantity, reason }),
  }),
  inventoryAudit: (productId: string | number) => adminRequest<{ adjustments: any[] }>(`/admin/inventory/${productId}/audit`),
  payments: () => adminRequest<any>('/admin/payments/reconciliation'),
};

export function clearAdminApiToken() {
  localStorage.removeItem('kzn_admin_token');
}
