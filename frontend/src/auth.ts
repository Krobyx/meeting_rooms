export type Role = 'ADMIN' | 'USER';

const TOKEN_KEY = 'token';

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
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

type JwtPayload = {
  sub?: number;
  role?: Role;
  exp?: number;
};

function getPayload(): JwtPayload | null {
  const token = getToken();
  if (!token) return null;

  const parts = token.split('.');
  if (parts.length !== 3) return null;

  try {
    return JSON.parse(base64UrlDecode(parts[1])) as JwtPayload;
  } catch {
    return null;
  }
}

export function isTokenExpired(): boolean {
  const payload = getPayload();
  if (!payload) return true;
  if (typeof payload.exp !== 'number') return false;
  return payload.exp * 1000 <= Date.now();
}

/* ===== ROLE ===== */

export function getRoleFromToken(): Role | null {
  if (isTokenExpired()) return null;
  return getPayload()?.role ?? null;
}

export function isAdmin() {
  return getRoleFromToken() === 'ADMIN';
}

/* ===== USER ID ===== */

export function getUserId(): number | null {
  if (isTokenExpired()) return null;
  const sub = getPayload()?.sub;
  return typeof sub === 'number' ? sub : null;
}

/* ===== AUTH ===== */

export function isLoggedIn() {
  const token = getToken();
  if (!token) return false;
  if (isTokenExpired()) {
    clearToken();
    return false;
  }
  return true;
}
