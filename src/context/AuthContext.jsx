import { createContext, useContext, useState, useEffect } from 'react';
import api, { AUTH_TOKEN_STORAGE_KEY } from '../api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('edulib_user');
    return savedUser ? JSON.parse(savedUser) : null;
  });

  const login = async (email, password, role) => {
    try {
      const response = await api.post('/api/auth/login', { email, password, role });
      const data = response?.data || {};

      const token = data.token || data.jwt || data.accessToken || null;
      if (!token) {
        throw new Error('Login response did not include a JWT token.');
      }

      const loggedInUser = {
        id: data.id || data.userId || data.user?.id || data.user?.userId || email,
        email: data.email || data.user?.email || email,
        role: data.role || data.user?.role || role
      };

      localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
      localStorage.setItem('edulib_user', JSON.stringify(loggedInUser));
      setUser(loggedInUser);
      return true;
    } catch (error) {
      console.error('Login API error:', error?.response?.data || error?.message || error);
      throw error;
    }
  };

  const register = async (userData) => {
    try {
      await api.post('/api/auth/register', userData);
      return true;
    } catch (error) {
      console.error('Register API error:', error?.response?.data || error?.message || error);
      const apiMessage =
        error?.response?.data?.message ||
        error?.response?.data?.error ||
        error?.message ||
        'Registration failed';
      throw new Error(apiMessage);
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    localStorage.removeItem('edulib_user');
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
