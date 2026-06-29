import { useState, useEffect, ReactNode } from 'react';
import { apiClient } from '@/lib/api';
import { AuthContext, AuthContextType } from '@/contexts/auth-context';

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [user, setUser] = useState<AuthContextType['user']>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedToken = localStorage.getItem('token');
    if (storedToken) {
      setToken(storedToken);
      apiClient.getCurrentUser()
        .then((response) => {
          setUser(response.user);
        })
        .catch(() => {
          localStorage.removeItem('token');
          setToken(null);
        })
        .finally(() => {
          setLoading(false);
        });
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email: string, password: string) => {
    const response = await apiClient.login(email, password);
    setToken(response.token);
    localStorage.setItem('token', response.token);

    const userResponse = await apiClient.getCurrentUser();
    setUser(userResponse.user);
  };

  const signup = async (email: string, password: string, displayName?: string) => {
    const response = await apiClient.signup(email, password, displayName);
    setToken(response.token);
    localStorage.setItem('token', response.token);

    const userResponse = await apiClient.getCurrentUser();
    setUser(userResponse.user);
  };

  const logout = async () => {
    try {
      await apiClient.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setToken(null);
      setUser(null);
      localStorage.removeItem('token');
    }
  };

  const value: AuthContextType = {
    user,
    token,
    login,
    signup,
    logout,
    loading,
    isAuthenticated: !!token && !!user,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};