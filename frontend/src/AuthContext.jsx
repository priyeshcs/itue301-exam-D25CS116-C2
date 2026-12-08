import { createContext, useCallback, useContext, useState } from 'react';

const AuthContext = createContext(null);
const storageKey = 'medislot-session';

function readSession() {
  try {
    return JSON.parse(sessionStorage.getItem(storageKey)) || {};
  } catch {
    return {};
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readSession);

  const login = useCallback((user, token) => {
    const nextSession = { user, token, role: user.role };
    sessionStorage.setItem(storageKey, JSON.stringify(nextSession));
    setSession(nextSession);
  }, []);

  const logout = useCallback(() => {
    sessionStorage.removeItem(storageKey);
    setSession({});
  }, []);

  const { user = null, token = null, role = null } = session;
  return <AuthContext.Provider value={{ user, token, role, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
