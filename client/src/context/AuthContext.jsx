import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../api/client';
const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('releasewatch_token'));
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(token));
  useEffect(() => {
    const unauthorized = () => { localStorage.removeItem('releasewatch_token'); setToken(null); setUser(null); };
    window.addEventListener('releasewatch:unauthorized', unauthorized);
    if (token) api('/auth/me', { token }).then((res) => setUser(res.data.user)).catch(() => unauthorized()).finally(() => setLoading(false));
    return () => window.removeEventListener('releasewatch:unauthorized', unauthorized);
  }, [token]);
  async function authenticate(endpoint, credentials) {
    const res = await api(endpoint, { method: 'POST', body: credentials, token: null });
    localStorage.setItem('releasewatch_token', res.data.token); setToken(res.data.token); setUser(res.data.user); return res.data.user;
  }
  function logout() { localStorage.removeItem('releasewatch_token'); setToken(null); setUser(null); }
  const value = useMemo(() => ({ token, user, loading, login: (data) => authenticate('/auth/login', data), register: (data) => authenticate('/auth/register', data), logout }), [token, user, loading]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
