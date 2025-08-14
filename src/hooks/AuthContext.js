import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as fbSignOut,
} from 'firebase/auth';
import { auth, db, isConfigured } from '../config/firebase';
import { doc, getDoc, setDoc, serverTimestamp, onSnapshot } from 'firebase/firestore';

const AuthContext = createContext(null);

async function ensureUserProfile(uid, email) {
  if (!isConfigured) return null;
  const ref = doc(db, 'users', uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    const profile = {
      userId: uid,
      email: email ?? '',
      rut: '',
      nombreCompleto: '',
      area: '',
      rol: 'empleado', // default
      createdAt: serverTimestamp(),
    };
    await setDoc(ref, profile, { merge: true });
    return profile;
  }
  return snap.data();
}

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [role, setRole] = useState(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    // Guard when Firebase is not configured: avoid calling onAuthStateChanged on null
    if (!auth) {
      setUser(null);
      setProfile(null);
      setRole(null);
      setInitializing(false);
      return;
    }

    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u && isConfigured) {
        try {
          const prof = await ensureUserProfile(u.uid, u.email);
          setProfile(prof);
          setRole(String(prof?.rol ?? 'empleado').toLowerCase());
        } catch (e) {
          console.warn('Failed to load/create user profile', e);
          setProfile(null);
          setRole('empleado');
        }
      } else {
        setProfile(null);
        setRole(null);
      }
      setInitializing(false);
    });
    return unsub;
  }, []);

  // Suscribe en tiempo real al perfil del usuario para reflejar cambios de rol hechos desde consola u otros paneles
  useEffect(() => {
    if (!user || !isConfigured) return;
    const ref = doc(db, 'users', user.uid);
    const unsub = onSnapshot(
      ref,
      (snap) => {
        if (snap.exists()) {
          const prof = snap.data();
          setProfile(prof);
          setRole(String(prof?.rol ?? 'empleado').toLowerCase());
        }
      },
      (err) => {
        console.warn('onSnapshot profile error', err);
      }
    );
    return unsub;
  }, [user, isConfigured]);

  const signIn = async (email, password) => {
    if (!auth) {
      throw new Error('Firebase Auth no está configurado. Agrega credenciales en app.json > extra.firebase.');
    }
    const cred = await signInWithEmailAndPassword(auth, email, password);
    if (cred?.user && isConfigured) {
      const prof = await ensureUserProfile(cred.user.uid, cred.user.email);
      setProfile(prof);
      setRole(String(prof?.rol ?? 'empleado').toLowerCase());
    }
    return cred;
  };

  const register = async (email, password) => {
    if (!auth) {
      throw new Error('Firebase Auth no está configurado. Agrega credenciales en app.json > extra.firebase.');
    }
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    if (cred?.user && isConfigured) {
      const prof = await ensureUserProfile(cred.user.uid, cred.user.email);
      setProfile(prof);
      setRole(String(prof?.rol ?? 'empleado').toLowerCase());
    }
    return cred;
  };

  const signOut = async () => {
    if (!auth) return;
    await fbSignOut(auth);
    setProfile(null);
    setRole(null);
  };

  const value = useMemo(
    () => ({ user, profile, role, initializing, signIn, register, signOut }),
    [user, profile, role, initializing]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};

export { AuthContext };