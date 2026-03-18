import { createContext, useContext, useState, useEffect } from 'react';
import api from '../utils/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(localStorage.getItem('smartserve_token'));
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Try to restore session from localStorage
        const storedToken = localStorage.getItem('smartserve_token');
        const storedUser = localStorage.getItem('smartserve_user');

        if (storedToken && storedUser) {
            try {
                const parsedUser = JSON.parse(storedUser);
                setUser(parsedUser);
                setToken(storedToken);
                
                // Verify token is still valid
                api.get('/auth/me')
                    .then(res => {
                        setUser(res.data.user);
                        localStorage.setItem('smartserve_user', JSON.stringify(res.data.user));
                    })
                    .catch(() => {
                        // Token expired or invalid, clear session
                        logout();
                    })
                    .finally(() => setLoading(false));
            } catch (error) {
                // Invalid stored data, clear session
                logout();
                setLoading(false);
            }
        } else {
            setLoading(false);
        }
    }, []);

    const login = async (email, password, firebaseToken = null) => {
        const payload = firebaseToken 
            ? { firebaseToken } 
            : { email, password };
        
        const res = await api.post('/auth/login', payload);
        
        if (res.data.success) {
            setToken(res.data.token);
            setUser(res.data.user);
            localStorage.setItem('smartserve_token', res.data.token);
            localStorage.setItem('smartserve_user', JSON.stringify(res.data.user));
        }
        
        return res.data;
    };

    const loginWithFirebase = async (firebaseToken) => {
        const res = await api.post('/auth/login', { firebaseToken });
        
        if (res.data.success) {
            setToken(res.data.token);
            setUser(res.data.user);
            localStorage.setItem('smartserve_token', res.data.token);
            localStorage.setItem('smartserve_user', JSON.stringify(res.data.user));
        }
        
        return res.data;
    };

    const register = async (userData) => {
        const res = await api.post('/auth/register', userData);
        
        if (res.data.success) {
            setToken(res.data.token);
            setUser(res.data.user);
            localStorage.setItem('smartserve_token', res.data.token);
            localStorage.setItem('smartserve_user', JSON.stringify(res.data.user));
        }
        
        return res.data;
    };

    const logout = () => {
        setToken(null);
        setUser(null);
        localStorage.removeItem('smartserve_token');
        localStorage.removeItem('smartserve_user');
    };

    return (
        <AuthContext.Provider value={{ user, token, loading, login, loginWithFirebase, register, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) throw new Error('useAuth must be used within AuthProvider');
    return context;
}
