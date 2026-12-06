import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  normalizeEmailToDocId,
  OWNER_ADMIN_EMAIL,
} from '../lib/firebase';
import type { AdminRole } from '../types/cms';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  isApprovedAdmin: boolean;
  adminRole: AdminRole | 'owner' | null;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  getFreshIdToken: () => Promise<string>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function syncUserProfile(u: User): Promise<void> {
  if (!u.email || !u.emailVerified) return;
  try {
    const ref = doc(db, 'users', u.uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: u.uid,
        email: u.email,
        displayName: u.displayName || '',
        photoURL: u.photoURL || '',
        createdAt: serverTimestamp(),
        lastLoginAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        displayName: u.displayName || '',
        photoURL: u.photoURL || '',
        lastLoginAt: serverTimestamp(),
      });
    }
  } catch {
    // Non-blocking profile sync
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isApprovedAdmin, setIsApprovedAdmin] = useState(false);
  const [adminRole, setAdminRole] = useState<AdminRole | 'owner' | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const checkAdminMembership = useCallback(async (u: User | null) => {
    if (!u || !u.email || !u.emailVerified) {
      setIsApprovedAdmin(false);
      setAdminRole(null);
      return;
    }

    const normalizedEmail = u.email.trim().toLowerCase();
    if (normalizedEmail === OWNER_ADMIN_EMAIL.toLowerCase()) {
      setIsApprovedAdmin(true);
      setAdminRole('owner');
      return;
    }

    try {
      const key = normalizeEmailToDocId(normalizedEmail);
      const snap = await getDoc(doc(db, 'allowedAdmins', key));
      if (snap.exists()) {
        const data = snap.data();
        setIsApprovedAdmin(true);
        setAdminRole(data?.role === 'admin' ? 'admin' : 'editor');
      } else {
        setIsApprovedAdmin(false);
        setAdminRole(null);
      }
    } catch {
      setIsApprovedAdmin(false);
      setAdminRole(null);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthError(null);
      if (nextUser) {
        await Promise.all([
          checkAdminMembership(nextUser),
          syncUserProfile(nextUser),
        ]);
      } else {
        setIsApprovedAdmin(false);
        setAdminRole(null);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, [checkAdminMembership]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      await checkAdminMembership(result.user);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in was cancelled or failed.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError(msg);
      }
    }
  }, [checkAdminMembership]);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
    setIsApprovedAdmin(false);
    setAdminRole(null);
  }, []);

  const getFreshIdToken = useCallback(async () => {
    if (!auth.currentUser) {
      throw new Error('Please sign in to continue.');
    }
    return auth.currentUser.getIdToken();
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isApprovedAdmin,
        adminRole,
        authError,
        signInWithGoogle,
        signOutUser,
        getFreshIdToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
