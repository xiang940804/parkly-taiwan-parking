import { createAuthClient } from '@neon/auth';

const baseUrl = import.meta.env.VITE_NEON_AUTH_URL || import.meta.env.NEON_AUTH_BASE_URL || '';
const client = baseUrl ? createAuthClient(baseUrl) : null;

async function token() {
  if (!client) return '';
  const result = await client.token();
  if (result.error) throw new Error(result.error.message || '無法取得登入憑證');
  return result.data?.token || '';
}

async function api(path, options = {}) {
  const bearer = await token();
  if (!bearer) throw new Error('請先登入 Parkly');
  const headers = new Headers(options.headers || {});
  headers.set('Accept', 'application/json');
  headers.set('Authorization', `Bearer ${bearer}`);
  if (options.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  const response = await fetch(path, { ...options, headers });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || `API ${response.status}`);
  return payload.data ?? payload;
}

window.ParklyAuth = {
  configured: Boolean(client),
  async session() {
    if (!client) return null;
    const result = await client.getSession();
    if (result.error) return null;
    return result.data || null;
  },
  async signUp({ name, email, password }) {
    if (!client) throw new Error('Neon Auth 尚未設定');
    const result = await client.signUp.email({ name, email, password });
    if (result.error) throw new Error(result.error.message || '註冊失敗');
    return result.data;
  },
  async signIn({ email, password }) {
    if (!client) throw new Error('Neon Auth 尚未設定');
    const result = await client.signIn.email({ email, password });
    if (result.error) throw new Error(result.error.message || '登入失敗');
    return result.data;
  },
  async signOut() {
    if (!client) return;
    const result = await client.signOut();
    if (result.error) throw new Error(result.error.message || '登出失敗');
  },
  api,
};
