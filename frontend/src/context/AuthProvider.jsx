import { useState } from 'react';
import { AuthContext } from './AuthContext';
import {
  apiRequest,
  clearSession,
  getSavedUser,
  saveSession,
} from '../lib/api';

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(getSavedUser);

  async function login(email, password) {
    const data = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    saveSession(data.token, data.user);
    setUser(data.user);
    return data.user;
  }

  function logout() {
    clearSession();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
