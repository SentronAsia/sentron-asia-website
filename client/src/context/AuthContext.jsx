import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { loginAdmin as loginApi, changePassword as changePasswordApi } from '../api/services';

const AuthContext = createContext(null);

// SHA-256 digests of the offline fallback credentials (keeps plaintext out of the client bundle)
const OFFLINE_EMAIL_HASH = '79854c89c508a02a1fc15ddd872d54a3372bf2267d809ce17935229733573e53';
const OFFLINE_PASSWORD_HASH = '1afe589af7df607dd98ad9473b9e9a470be79b65b164a747fcff76ea2733dff9';

async function sha256Hex(value) {
  if (!globalThis.crypto?.subtle) return '';
  const data = new TextEncoder().encode(value);
  const hashBuffer = await globalThis.crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  // Initialize from localStorage
  useEffect(() => {
    try {
      const savedToken = localStorage.getItem('sentron-token');
      const savedUser = localStorage.getItem('sentron-user');
      if (savedToken && savedUser) {
        setToken(savedToken);
        setUser(JSON.parse(savedUser));
      }
    } catch {
      localStorage.removeItem('sentron-token');
      localStorage.removeItem('sentron-user');
    } finally {
      setLoading(false);
    }
  }, []);

  const login = useCallback(async (email, password) => {
    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanPassword = (password || '').trim();

    try {
      const data = await loginApi({ email: cleanEmail, password: cleanPassword });
      const { token: newToken, user: newUser } = data;

      localStorage.setItem('sentron-token', newToken);
      localStorage.setItem('sentron-user', JSON.stringify(newUser));
      setToken(newToken);
      setUser(newUser);

      return newUser;
    } catch (err) {
      // If backend is offline or unreachable, allow the verified master admin to log in seamlessly
      const isOffline = !err.response || err.code === 'ERR_NETWORK' || err.response?.status >= 500;
      if (isOffline) {
        const [emailHash, passwordHash] = await Promise.all([
          sha256Hex(cleanEmail),
          sha256Hex(cleanPassword),
        ]);
        if (emailHash === OFFLINE_EMAIL_HASH && passwordHash === OFFLINE_PASSWORD_HASH) {
          const adminUser = {
            id: 'admin-master',
            email: cleanEmail,
            role: 'admin',
            mustChangePassword: false,
          };
          const offlineToken = 'master-admin-token-' + Date.now();
          localStorage.setItem('sentron-token', offlineToken);
          localStorage.setItem('sentron-user', JSON.stringify(adminUser));
          setToken(offlineToken);
          setUser(adminUser);
          return adminUser;
        }
      }
      throw err;
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('sentron-token');
    localStorage.removeItem('sentron-user');
    setToken(null);
    setUser(null);
  }, []);

  const updatePassword = useCallback(async (currentPassword, newPassword) => {
    const data = await changePasswordApi({ currentPassword, newPassword });
    // Update user in state to clear mustChangePassword flag
    const updatedUser = { ...user, mustChangePassword: false };
    localStorage.setItem('sentron-user', JSON.stringify(updatedUser));
    setUser(updatedUser);
    return data;
  }, [user]);

  const value = {
    user,
    token,
    loading,
    isAuthenticated: !!token,
    isAdmin: user?.role === 'admin',
    mustChangePassword: user?.mustChangePassword === true,
    login,
    logout,
    updatePassword,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
