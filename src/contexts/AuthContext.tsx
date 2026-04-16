import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  type User, 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithCredential
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { GoogleAuth } from '@codetrix-studio/capacitor-google-auth';
import { Capacitor } from '@capacitor/core';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    console.log("AuthContext: Initializing...");
    
    // Safety timeout to prevent permanent loading screens
    const safetyTimer = setTimeout(() => {
      if (loading) {
        console.warn("AuthContext: Auth initialization timed out. Proceeding...");
        setLoading(false);
      }
    }, 4500);

    // Initialize GoogleAuth for native platforms
    if (Capacitor.isNativePlatform()) {
      try {
        GoogleAuth.initialize();
      } catch (err) {
        console.error("AuthContext: GoogleAuth.initialize error:", err);
      }
    }

    const unsubscribe = onAuthStateChanged(auth, (user: User | null) => {
      console.log("AuthContext: State changed, user:", user?.email || "none");
      clearTimeout(safetyTimer);
      setUser(user);
      setLoading(false);
    }, (error) => {
      console.error("AuthContext: onAuthStateChanged error:", error);
      clearTimeout(safetyTimer);
      setLoading(false);
      alert(`Authentication Status Error: ${error.message}`);
    });

    return () => {
      unsubscribe();
      clearTimeout(safetyTimer);
    };
  }, []);

  const login = async () => {
    try {
      console.log("AuthContext: Starting login flow...");
      if (Capacitor.isNativePlatform()) {
        const googleUser = await GoogleAuth.signIn();
        console.log("AuthContext: Google Sign-In success, getting credits...");
        const credential = GoogleAuthProvider.credential(googleUser.authentication.idToken);
        await signInWithCredential(auth, credential);
        console.log("AuthContext: Firebase Sign-In success");
      } else {
        await signInWithPopup(auth, googleProvider);
      }
    } catch (error: any) {
      console.error("Login failed:", error);
      const errorMessage = error?.message || error?.details || "Unknown Error";
      const errorCode = error?.code || "";
      alert(`Google Login failed: ${errorMessage} ${errorCode ? `(${errorCode})` : ""}`);
    }
  };

  const logout = () => signOut(auth);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
