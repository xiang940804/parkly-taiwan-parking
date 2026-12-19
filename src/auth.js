import { createAuthClient } from '@neon/auth';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  getRedirectResult,
  signInAnonymously,
  signInWithPopup,
  signInWithRedirect,
  signOut as firebaseSignOut,
} from 'firebase/auth';

const neonBaseUrl = import.meta.env.VITE_NEON_AUTH_URL || import.meta.env.NEON_AUTH_BASE_URL || '';
const neonClient = neonBaseUrl ? createAuthClient(neonBaseUrl) : null;

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
};
const firebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId && firebaseConfig.appId);
const firebaseAuth = firebaseConfigured ? getAuth(initializeApp(firebaseConfig)) : null;
const firebaseReady = firebaseAuth
  ? Promise.all([firebaseAuth.authStateReady(), getRedirectResult(firebaseAuth).catch(() => null)])
  : Promise.resolve();

function friendlyFirebaseError(error) {
  const messages = {
    'auth/popup-closed-by-user': '登入視窗已關閉',
    'auth/popup-blocked': '瀏覽器阻擋登入視窗，請允許彈出式視窗後重試',
    'auth/unauthorized-domain': '目前網域尚未加入 Firebase 授權網域',
    'auth/operation-not-allowed': '此登入方式尚未在 Firebase Console 啟用',
    'auth/account-exists-with-different-credential': '這個信箱已使用其他登入方式，請先用原方式登入',
  };
  return new Error(messages[error?.code] || error?.message || '社群登入失敗');
}

async function neonToken() {
  if (!neonClient) return '';
  const result = await neonClient.token();
  if (result.error) throw new Error(result.error.message || '無法取得登入憑證');
  return result.data?.token || '';
}

async function token(forceRefresh = false) {
  await firebaseReady;
  if (firebaseAuth?.currentUser) return firebaseAuth.currentUser.getIdToken(forceRefresh);
  return neonToken();
}

async function api(path, options = {}) {
  const request = async (forceRefresh = false) => {
    const bearer = await token(forceRefresh);
    if (!bearer) throw new Error('請先登入 Parkly');
    const headers = new Headers(options.headers || {});
    headers.set('Accept', 'application/json');
    headers.set('Authorization', `Bearer ${bearer}`);
    if (options.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
    return fetch(path, { ...options, headers });
  };

  let response = await request(false);
  // A rejected token has not executed the protected operation yet, so it is
  // safe to refresh the credential and retry the original request once.
  if (response.status === 401) response = await request(true);
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || `API ${response.status}`);
  return payload.data ?? payload;
}

async function socialSignIn(providerName) {
  if (!firebaseAuth) throw new Error('Firebase Authentication 尚未設定');
  if (providerName === 'guest') {
    try {
      return await signInAnonymously(firebaseAuth);
    } catch (error) {
      throw friendlyFirebaseError(error);
    }
  }
  const provider = new GoogleAuthProvider();
  try {
    const useRedirect = window.matchMedia('(max-width: 760px)').matches;
    if (useRedirect) return signInWithRedirect(firebaseAuth, provider);
    return await signInWithPopup(firebaseAuth, provider);
  } catch (error) {
    throw friendlyFirebaseError(error);
  }
}

window.ParklyAuth = {
  configured: Boolean(neonClient || firebaseAuth),
  providers: { email: Boolean(neonClient), google: Boolean(firebaseAuth), guest: Boolean(firebaseAuth) },
  async session() {
    await firebaseReady;
    if (firebaseAuth?.currentUser) {
      const user = firebaseAuth.currentUser;
      return { provider: 'firebase', user: { id: user.uid, name: user.isAnonymous ? 'Parkly 訪客' : user.displayName, email: user.email, image: user.photoURL, isAnonymous: user.isAnonymous } };
    }
    if (!neonClient) return null;
    const result = await neonClient.getSession();
    if (result.error) return null;
    return result.data ? { ...result.data, provider: 'neon' } : null;
  },
  async signUp({ name, email, password }) {
    if (!neonClient) throw new Error('Neon Auth 尚未設定');
    const result = await neonClient.signUp.email({ name, email, password });
    if (result.error) throw new Error(result.error.message || '註冊失敗');
    return result.data;
  },
  async signIn({ email, password }) {
    if (!neonClient) throw new Error('Neon Auth 尚未設定');
    const result = await neonClient.signIn.email({ email, password });
    if (result.error) throw new Error(result.error.message || '登入失敗');
    return result.data;
  },
  signInWithGoogle: () => socialSignIn('google'),
  signInAsGuest: () => socialSignIn('guest'),
  async signOut() {
    if (firebaseAuth?.currentUser) await firebaseSignOut(firebaseAuth);
    if (neonClient) {
      const result = await neonClient.signOut();
      if (result.error) throw new Error(result.error.message || '登出失敗');
    }
  },
  api,
};
