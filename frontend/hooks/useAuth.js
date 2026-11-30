'use client';
/**
 * hooks/useAuth.js
 *
 * Global authentication state using React Context + useReducer.
 * Provides: user, loading, login(), register(), logout()
 *
 * WHY Context here instead of a state management library (Redux/Zustand)?
 *   Auth state is app-wide but simple — it's just one user object.
 *   Context is the idiomatic React solution. Redux would be overkill here.
 */
import { createContext, useContext, useReducer, useEffect, useCallback } from 'react';
import { authService } from '../services/index';

const AuthContext = createContext(null);

const initialState = { user: null, loading: true, error: null };

const reducer = (state, action) => {
  switch (action.type) {
    case 'SET_USER':    return { ...state, user: action.payload, loading: false, error: null };
    case 'SET_LOADING': return { ...state, loading: action.payload };
    case 'SET_ERROR':   return { ...state, error: action.payload, loading: false };
    case 'LOGOUT':      return { ...initialState, loading: false };
    default:            return state;
  }
};

export function AuthProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  // On mount, check if user has a valid session (cookie)
  useEffect(() => {
    const checkSession = async () => {
      try {
        const res = await authService.me();
        dispatch({ type: 'SET_USER', payload: res.data.data.user });
      } catch {
        dispatch({ type: 'LOGOUT' });
      }
    };
    checkSession();
  }, []);

  const login = useCallback(async (credentials) => {
    dispatch({ type: 'SET_LOADING', payload: true });
    const res = await authService.login(credentials);
    dispatch({ type: 'SET_USER', payload: res.data.data.user });
    return res.data.data.user;
  }, []);

  const register = useCallback(async (data) => {
    dispatch({ type: 'SET_LOADING', payload: true });
    const res = await authService.register(data);
    dispatch({ type: 'SET_USER', payload: res.data.data.user });
    return res.data.data.user;
  }, []);

  const logout = useCallback(async () => {
    await authService.logout().catch(() => {});
    dispatch({ type: 'LOGOUT' });
    window.location.href = '/login';
  }, []);

  return (
    <AuthContext.Provider value={{ ...state, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
