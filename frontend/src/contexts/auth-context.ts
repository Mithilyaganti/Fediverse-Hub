import { createContext } from 'react';

export interface User {
  id: string;
  email: string;
  displayName?: string;
  bio?: string;
  avatarUrl?: string;
  settings?: {
    theme: string;
    language: string;
    notificationsEnabled: boolean;
    emailNotifications: boolean;
  };
  createdAt: string;
  updatedAt: string;
}

export interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, displayName?: string) => Promise<void>;
  logout: () => Promise<void>;
  loading: boolean;
  isAuthenticated: boolean;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);