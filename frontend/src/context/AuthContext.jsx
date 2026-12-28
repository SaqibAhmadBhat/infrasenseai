import { createContext, useContext, useState, useEffect } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Local browser demo registry for citizen/offline preview sessions
  const [usersDb, setUsersDb] = useState([]);

  useEffect(() => {
    try {
      const storedSession = localStorage.getItem('auth_session');
      if (storedSession) {
        const parsed = JSON.parse(storedSession);
        if (parsed && typeof parsed === 'object') setUser(parsed);
      }
      const rawUsers = localStorage.getItem('app_users_db');
      const parsedUsers = rawUsers ? JSON.parse(rawUsers) : [];
      if (Array.isArray(parsedUsers)) {
        // Purge any legacy client-seeded default admin accounts
        const cleaned = parsedUsers.filter((u) => u && u.email !== 'admin@gmail.com');
        if (cleaned.length !== parsedUsers.length) {
          localStorage.setItem('app_users_db', JSON.stringify(cleaned));
        }
        setUsersDb(cleaned);
      }
    } catch {
      void 0;
    } finally {
      setLoading(false);
    }
  }, []);

  const saveUserToDb = (newUser) => {
    const updated = [...usersDb, newUser];
    setUsersDb(updated);
    localStorage.setItem('app_users_db', JSON.stringify(updated));
    return newUser;
  };

  // Staff logins authenticate against `/api/auth/login` with server-side credentials.
  // Self-registered citizen evaluation profiles are stored locally in the browser only.
  const loginWithCredentials = async (email, password, expectedRole) => {
    if (expectedRole === 'admin') {
      try {
        const res = await authAPI.login({ username: email, password });
        if (res.data?.success && res.data?.user) {
          const session = {
            ...res.data.user,
            role: 'admin',
            superadmin: true,
            demo: false,
            status: 'active',
          };
          localStorage.setItem('auth_session', JSON.stringify(session));
          setUser(session);
          return { success: true };
        }
      } catch (err) {
        const msg = err?.response?.data?.error || 'Invalid operator credentials or server authentication disabled.';
        return { success: false, error: msg };
      }
    }

    const dbRole = expectedRole === 'citizen' ? 'user' : expectedRole;
    const found = usersDb.find((u) => u.email === email && u.password === password && u.role === dbRole);
    if (!found) {
      return { success: false, error: 'Invalid credentials or unregistered citizen evaluation profile.' };
    }

    const session = { ...found, demo: false, status: 'active' };
    delete session.password;
    localStorage.setItem('auth_session', JSON.stringify(session));
    setUser(session);
    return { success: true };
  };

  const registerUser = (name, email, password, state, district) => {
    if (usersDb.find(u => u.email === email)) return { success: false, error: 'Email already registered.' };
    
    // Status immediately active for citizens
    const newUser = { role: 'user', name, email, password, username: name, state, district, status: 'active' };
    saveUserToDb(newUser);
    
    // Return success without logging them in immediately
    return { success: true, message: 'Registration successful. You can now sign in.' };
  };

  const registerAdmin = (email, password, state, district) => {
    if (usersDb.find(u => u.email === email)) return { success: false, error: 'Email already registered.' };
    
    // Auto-approved so registered admins can sign in immediately
    const newAdmin = { role: 'admin', email, password, state, district, username: email.split('@')[0], status: 'active' };
    saveUserToDb(newAdmin);
    
    return { success: true, message: 'Registration approved. You can now sign in.' };
  };

  // --- SuperAdmin Tools ---
  const updateSuperAdminFilter = (state, district) => {
    if (user && user.superadmin) {
       setUser({ ...user, state, district });
    }
  };

  const getAllAdmins = () => usersDb.filter(u => u.role === 'admin');
  
  const approveAdmin = (email) => {
    const updated = usersDb.map(u => (u.email === email && u.role === 'admin') ? { ...u, status: 'active' } : u);
    setUsersDb(updated);
    localStorage.setItem('app_users_db', JSON.stringify(updated));
  };

  const approveAllAdmins = () => {
    const updated = usersDb.map(u => (u.role === 'admin') ? { ...u, status: 'active' } : u);
    setUsersDb(updated);
    localStorage.setItem('app_users_db', JSON.stringify(updated));
  };
  
  const rejectAdmin = (email) => {
    const updated = usersDb.filter(u => !(u.email === email && u.role === 'admin'));
    setUsersDb(updated);
    localStorage.setItem('app_users_db', JSON.stringify(updated));
  };

  // Reserved helpers for potential geolocation/admin callbacks
  const loginAdmin = () => {};

  const loginUser = () => {};

  const loginDemo = (portal = 'admin') => {
    const session = portal === 'citizen'
      ? { role: 'user', name: 'Demo Citizen', email: 'citizen@infrasenseai.online', username: 'Demo Citizen', state: 'Tamil Nadu', district: 'Kanniyakumari', demo: true, status: 'active' }
      : { role: 'admin', state: '', district: '', email: 'demo@infrasenseai.online', username: 'Read-Only Preview', superadmin: true, demo: true, status: 'active' };
    localStorage.setItem('auth_session', JSON.stringify(session));
    setUser(session);
    return { success: true };
  };

  const logout = () => {
    localStorage.removeItem('auth_session');
    setUser(null);
    authAPI.logout().catch(() => {});
    if (window.location.pathname !== '/') {
      window.history.replaceState(null, '', '/');
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  };

  return (
    <AuthContext.Provider value={{ 
      user, loading, loginWithCredentials, registerUser, registerAdmin, 
      loginAdmin, loginUser, loginDemo, logout, getAllAdmins, approveAdmin, approveAllAdmins, rejectAdmin, updateSuperAdminFilter
    }}>
      {children}
    </AuthContext.Provider>
  );
};
