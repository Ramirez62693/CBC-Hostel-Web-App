import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api/auth`;

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('netflix_token'));
  const [loading, setLoading] = useState(true);

  // Set axios default header
  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } else {
      delete axios.defaults.headers.common['Authorization'];
    }
  }, [token]);

  // Fetch current user on mount
  useEffect(() => {
    const fetchUser = async () => {
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const response = await axios.get(`${API}/me`);
        setUser(response.data);
      } catch (error) {
        console.error('Auth error:', error);
        localStorage.removeItem('netflix_token');
        setToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [token]);

  const login = useCallback(async (email, password) => {
    const response = await axios.post(`${API}/login`, { email, password });
    const { access_token, user: userData } = response.data;
    
    localStorage.setItem('netflix_token', access_token);
    setToken(access_token);
    setUser(userData);
    
    return userData;
  }, []);

  const register = useCallback(async (email, password, name, inviteCode) => {
    const response = await axios.post(`${API}/register`, {
      email,
      password,
      name,
      invite_code: inviteCode
    });
    const { access_token, user: userData } = response.data;
    
    localStorage.setItem('netflix_token', access_token);
    setToken(access_token);
    setUser(userData);
    
    return userData;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('netflix_token');
    setToken(null);
    setUser(null);
  }, []);

  const validateInviteCode = useCallback(async (code) => {
    const response = await axios.post(`${API}/validate-code?code=${code}`);
    return response.data;
  }, []);

  const isAdmin = user?.role === 'admin';

  const value = {
    user,
    token,
    loading,
    isAuthenticated: !!user,
    isAdmin,
    login,
    register,
    logout,
    validateInviteCode
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
