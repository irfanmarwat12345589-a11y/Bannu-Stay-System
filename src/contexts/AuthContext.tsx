import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  auth,
  BOOTSTRAP_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
} from '../services/firebase';
import type { UserProfile } from '../types';

interface AuthContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  userProfile: UserProfile | null;
  isAdmin: boolean;
  isOwner: boolean;
  isVerified: boolean;
  signInWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (
    fullName: string,
    email: string,
    password: string,
    phone?: string,
  ) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [hasAdminDoc, setHasAdminDoc] = useState(false);

  const loadOrCreateUserProfile = useCallback(async (user: User) => {
    const userRef = doc(db, 'users', user.uid);
    try {
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        setUserProfile({ id: snap.id, ...(snap.data() as Omit<UserProfile, 'id'>) });
      } else if (user.emailVerified && user.email) {
        const newProfile = {
          fullName: (user.displayName || user.email.split('@')[0] || 'Guest').slice(0, 120),
          email: user.email.slice(0, 160),
          phone: (user.phoneNumber || '').slice(0, 30),
          role: 'customer' as const,
          preferredLanguage: 'en' as const,
          approvedHotelIds: [] as string[],
          accountStatus: 'active' as const,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        await setDoc(userRef, newProfile);
        const createdSnap = await getDoc(userRef);
        if (createdSnap.exists()) {
          setUserProfile({ id: createdSnap.id, ...(createdSnap.data() as Omit<UserProfile, 'id'>) });
        }
      } else {
        setUserProfile(null);
      }

      if (user.emailVerified) {
        const adminSnap = await getDoc(doc(db, 'admins', user.uid));
        setHasAdminDoc(adminSnap.exists());
      } else {
        setHasAdminDoc(false);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          await loadOrCreateUserProfile(user);
        } catch (err) {
          console.error('Failed loading user profile:', err);
        }
      } else {
        setUserProfile(null);
        setHasAdminDoc(false);
      }
      setAuthReady(true);
    });
    return unsub;
  }, [loadOrCreateUserProfile]);

  const signInWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const result = await signInWithPopup(auth, provider);
    if (result.user) {
      await loadOrCreateUserProfile(result.user);
    }
  };

  const loginWithEmail = async (email: string, password: string) => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    if (cred.user) {
      await loadOrCreateUserProfile(cred.user);
    }
  };

  const registerWithEmail = async (
    fullName: string,
    email: string,
    password: string,
    phone?: string,
  ) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (cred.user) {
      await updateProfile(cred.user, { displayName: fullName.trim().slice(0, 120) });
      await sendEmailVerification(cred.user);
      if (phone) {
        localStorage.setItem(`pending_phone_${cred.user.uid}`, phone.slice(0, 30));
      }
    }
  };

  const resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  const resendVerification = async () => {
    if (auth.currentUser && !auth.currentUser.emailVerified) {
      await sendEmailVerification(auth.currentUser);
    }
  };

  const logout = async () => {
    await signOut(auth);
    setUserProfile(null);
    setHasAdminDoc(false);
  };

  const refreshProfile = async () => {
    if (auth.currentUser) {
      await auth.currentUser.reload();
      setFirebaseUser({ ...auth.currentUser });
      await loadOrCreateUserProfile(auth.currentUser);
    }
  };

  const isVerified = Boolean(firebaseUser?.emailVerified);
  const isBootstrapAdmin =
    isVerified && firebaseUser?.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();
  const isAdmin = isVerified && (isBootstrapAdmin || hasAdminDoc || userProfile?.role === 'admin');
  const isOwner =
    isVerified &&
    ((userProfile?.approvedHotelIds && userProfile.approvedHotelIds.length > 0) ||
      userProfile?.role === 'owner');

  return (
    <AuthContext.Provider
      value={{
        authReady,
        firebaseUser,
        userProfile,
        isAdmin,
        isOwner,
        isVerified,
        signInWithGoogle,
        loginWithEmail,
        registerWithEmail,
        resetPassword,
        resendVerification,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
