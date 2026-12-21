const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(
  /\/$/,
  ''
);

export function getToken() {
  return localStorage.getItem('vaultpayToken');
}

export function getSavedUser() {
  try {
    const saved = localStorage.getItem('vaultpayUser');
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
}

export function saveSession(token, user) {
  localStorage.setItem('vaultpayToken', token);
  localStorage.setItem('vaultpayUser', JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem('vaultpayToken');
  localStorage.removeItem('vaultpayUser');
}

export async function apiRequest(path, options = {}) {
  const token = getToken();
  const response = await fetch(API_URL + path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
      ...(options.headers || {}),
    },
  });

  const data = await response.json().catch(function () {
    return {};
  });

  if (!response.ok) {
    throw new Error(data.message || 'Request failed. Please try again.');
  }
  return data;
}

export async function downloadInvoicePdf(invoice) {
  const token = getToken();
  const response = await fetch(
    API_URL + '/api/invoices/' + invoice.id + '/receipt',
    {
      headers: token ? { Authorization: 'Bearer ' + token } : {},
    }
  );

  if (!response.ok) {
    const data = await response.json().catch(function () {
      return {};
    });
    throw new Error(data.message || 'Could not download the PDF');
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'receipt-' + invoice.invoiceNumber + '.pdf';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export async function startCheckout(invoiceId) {
  const data = await apiRequest('/api/invoices/' + invoiceId + '/checkout', {
    method: 'POST',
    body: JSON.stringify({}),
  });
  window.location.assign(data.url);
}
