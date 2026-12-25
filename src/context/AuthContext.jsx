import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../lib/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [workspaces, setWorkspaces] = useState([]);
  const [activeWorkspace, setActiveWorkspace] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const data = await apiRequest('/api/auth/me');
      setUser(data.user);
      setWorkspaces(data.workspaces || []);
      setActiveWorkspace(data.activeWorkspace || null);
    } catch {
      setUser(null);
      setWorkspaces([]);
      setActiveWorkspace(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const login = async (email, password, code) => {
    const data = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email, password, code }
    });
    if (data.needCode) return data;
    setUser(data.user);
    setWorkspaces(data.workspaces || []);
    setActiveWorkspace(data.activeWorkspace || null);
    return data;
  };

  const signup = async (name, email, password, accountType, adminCode) => {
    const data = await apiRequest('/api/auth/signup', {
      method: 'POST',
      body: { name, email, password, accountType, adminCode }
    });
    setUser(data.user);
    setWorkspaces(data.workspaces || []);
    setActiveWorkspace(data.activeWorkspace || null);
    return data;
  };

  const logout = async () => {
    await apiRequest('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setUser(null);
    setWorkspaces([]);
    setActiveWorkspace(null);
  };

  const switchWorkspace = async (workspaceId) => {
    const data = await apiRequest('/api/workspaces/switch', {
      method: 'POST',
      body: { workspaceId }
    });
    setWorkspaces(data.workspaces || []);
    setActiveWorkspace(data.activeWorkspace || null);
    return data;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        workspaces,
        setWorkspaces,
        activeWorkspace,
        setActiveWorkspace,
        loading,
        refresh,
        login,
        signup,
        logout,
        switchWorkspace
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
