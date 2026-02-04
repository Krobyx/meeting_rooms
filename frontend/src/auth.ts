export type Role = 'ADMIN' | 'USER';

function base64UrlDecode(input: string) {
  const base64 = input.replace(/-/g, '+').replace(/_/g, '/');
  const pad = '='.repeat((4 - (base64.length % 4)) % 4);
  const str = atob(base64 + pad);
  try {
    return decodeURIComponent(
      str
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join(''),
    );
  } catch {
    return str;
  }
}

export function getToken() {
  return localStorage.getItem('token') || '';
}

function getPayload(): any | null {
  const token = getToken();
  if (!token) return null;

  const parts = token.split('.');
  if (parts.length !== 3) return null;

  try {
    return JSON.parse(base64UrlDecode(parts[1]));
  } catch {
    return null;
  }
}

/* ===== ROLE ===== */

export function getRoleFromToken(): Role | null {
  const payload = getPayload();
  return payload?.role ?? null;
}

export function isAdmin() {
  return getRoleFromToken() === 'ADMIN';
}

/* ===== USER ID ===== */

export function getUserId(): number | null {
  const payload = getPayload();
  return typeof payload?.sub === 'number' ? payload.sub : null;
}

/* ===== AUTH ===== */

export function isLoggedIn() {
  return !!getToken();
}
