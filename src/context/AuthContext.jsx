import { createContext, useContext, useState } from 'react';
import { api } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('trackfolio_user');
    return stored ? JSON.parse(stored) : null;
  });

  async function login(email, password) {
    const data = await api.login({ email, password });
    localStorage.setItem('trackfolio_token', data.token);
    localStorage.setItem('trackfolio_user', JSON.stringify(data.user));
    setUser(data.user);
    return data;
  }

  async function signup(name, email, password) {
    const data = await api.signup({ name, email, password });
    localStorage.setItem('trackfolio_token', data.token);
    localStorage.setItem('trackfolio_user', JSON.stringify(data.user));
    setUser(data.user);
    return data;
  }

  function logout() {
    localStorage.removeItem('trackfolio_token');
    localStorage.removeItem('trackfolio_user');
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
