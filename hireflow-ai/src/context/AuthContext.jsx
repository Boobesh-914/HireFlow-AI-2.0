import {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react';

import {
  signIn as loginRequest,
  signUp as signupRequest,
} from '../services/auth.js';

const AuthContext = createContext(null);

const STORAGE_KEY = 'hireflow-auth-v1';

function loadSession() {
  try {
    const saved = sessionStorage.getItem(STORAGE_KEY);

    if (!saved) return null;

    const session = JSON.parse(saved);

    if (!session?.token || !session?.user) {
      return null;
    }

    return session;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(loadSession);

  useEffect(() => {
    try {
      if (session) {
        sessionStorage.setItem(
          STORAGE_KEY,
          JSON.stringify(session)
        );
      } else {
        sessionStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      console.error('Could not save authentication session.');
    }
  }, [session]);

  const login = async (email, password) => {
    const result = await loginRequest(email, password);

    setSession({
      token: result.token,
      user: result.user,
    });

    return result;
  };

  const signup = async (name, email, password) => {
    const result = await signupRequest(
      name,
      email,
      password
    );

    setSession({
      token: result.token,
      user: result.user,
    });

    return result;
  };

  const logout = () => {
    setSession(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user: session?.user || null,
        token: session?.token || null,
        isAuthenticated: Boolean(session?.token && session?.user),
        login,
        signup,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth must be used inside AuthProvider'
    );
  }

  return context;
}