import api, { getErrorMessage } from '../services/api';

const GUEST_ORDERS_KEY = 'canteen_guest_orders';

export function getSavedGuestOrders() {
  try {
    const raw = localStorage.getItem(GUEST_ORDERS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveGuestOrderRecord(order) {
  if (!order?.id || !order?.guestReceiptToken) return;
  try {
    const existing = getSavedGuestOrders().filter((o) => o.id !== order.id);
    const next = [
      {
        id: order.id,
        orderNumber: order.orderNumber,
        customerPhone: order.customerPhone,
        guestReceiptToken: order.guestReceiptToken,
        createdAt: order.createdAt || new Date().toISOString(),
      },
      ...existing,
    ].slice(0, 20);
    localStorage.setItem(GUEST_ORDERS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}

export function getGuestTokenForOrder(order) {
  if (!order) return null;
  if (order.guestReceiptToken) return order.guestReceiptToken;
  const saved = getSavedGuestOrders().find((g) => g.id === order.id || g.orderNumber === order.orderNumber);
  return saved?.guestReceiptToken || null;
}

export async function extractBlobErrorMessage(err) {
  const data = err?.response?.data;
  if (data instanceof Blob) {
    try {
      const text = await data.text();
      const parsed = JSON.parse(text);
      if (parsed?.error?.message) return parsed.error.message;
    } catch {
      // Fallback below
    }
  }
  return getErrorMessage(err);
}

export function triggerBrowserDownload(blobData, filename, mimeType) {
  const blob = new Blob([blobData], { type: mimeType });
  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.URL.revokeObjectURL(url);
}

export async function downloadOrderBillPdf(order, explicitGuestToken = null) {
  const token = explicitGuestToken || getGuestTokenForOrder(order);
  const query = token ? `?token=${encodeURIComponent(token)}` : '';
  const res = await api.get(`/orders/${order.id}/bill${query}`, { responseType: 'blob' });
  triggerBrowserDownload(res.data, `Canteen_Bill_Order_${order.orderNumber}.pdf`, 'application/pdf');
}

export async function downloadAdminReport(endpoint, filename, mimeType) {
  const res = await api.get(endpoint, { responseType: 'blob' });
  triggerBrowserDownload(res.data, filename, mimeType);
}
