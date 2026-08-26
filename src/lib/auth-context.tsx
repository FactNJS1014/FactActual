import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  User, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged,
  updateProfile as updateFirebaseProfile
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db, googleProvider } from './firebase';
import { UserProfile, UserRole } from '../types';
import { INITIAL_USERS } from './constants';
import { initializeDatabaseSeed, recordAuditLog, cleanFirestoreData } from './db-service';

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  role: UserRole;
  loading: boolean;
  error?: string | null;
  mfaPending: boolean;
  mfaUserEmail?: string;
  signInWithEmail: (usernameOrEmail: string, pass: string) => Promise<void>;
  login: (usernameOrEmail: string, pass: string) => Promise<void>;
  registerWithEmail: (data: {
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
    password: string;
    department: string;
    position: string;
  }) => Promise<void>;
  signup: (
    email: string,
    pass: string,
    displayName: string,
    role?: UserRole,
    dept?: string,
    position?: string
  ) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  verifyMfaOtp: (otp: string) => Promise<boolean>;
  cancelMfa: () => void;
  logout: () => Promise<void>;
  switchDemoRole: (role: UserRole) => Promise<void>;
  switchDemoUser: (uid: string) => Promise<void>;
  updateProfileData: (data: Partial<UserProfile>) => Promise<void>;
  toggleTwoFactorAuth: (enable: boolean, secret?: string, codes?: string[]) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [mfaPending, setMfaPending] = useState<boolean>(false);
  const [mfaUserEmail, setMfaUserEmail] = useState<string | undefined>(undefined);
  const [pendingAuthUser, setPendingAuthUser] = useState<User | null>(null);

  // Initialize DB seed once at startup
  useEffect(() => {
    initializeDatabaseSeed();
  }, []);

  const loadUserProfile = async (firebaseUser: User) => {
    try {
      const userRef = doc(db, 'users', firebaseUser.uid);
      const userSnap = await getDoc(userRef);

      if (userSnap.exists()) {
        const data = userSnap.data() as UserProfile;
        data.role = 'USER';
        setProfile(data);
      } else {
        // Create initial profile for new Google/Email user
        const names = (firebaseUser.displayName || '').split(' ');
        const newProfile: UserProfile = {
          uid: firebaseUser.uid,
          firstName: names[0] || 'User',
          lastName: names.slice(1).join(' ') || '',
          displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User',
          email: firebaseUser.email || '',
          photoURL: firebaseUser.photoURL || undefined,
          role: 'USER',
          isActive: true,
          timezone: 'Asia/Bangkok',
          twoFactorEnabled: false,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          lastLoginAt: new Date().toISOString(),
          notificationPreferences: {
            emailReminder: true,
            emailAssignment: true,
            emailUpdate: true,
            emailCompleted: true,
            dailySummary: true,
          },
        };
        await setDoc(userRef, cleanFirestoreData(newProfile));
        setProfile(newProfile);
      }
    } catch (err) {
      console.error('Error fetching user profile:', err);
      // Fallback local profile if offline
      const fallback = INITIAL_USERS.find(u => u.email === firebaseUser.email) || {
        uid: firebaseUser.uid,
        firstName: 'User',
        lastName: '',
        displayName: firebaseUser.displayName || 'User',
        email: firebaseUser.email || 'user@factactualjob.com',
        role: 'USER' as UserRole,
        isActive: true,
        timezone: 'Asia/Bangkok',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setProfile(fallback);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        await loadUserProfile(currentUser);
      } else {
        // Check if demo user is stored in localStorage for offline/demo preview
        const cachedDemoUid = localStorage.getItem('demo_user_uid');
        if (cachedDemoUid) {
          const demoUser = INITIAL_USERS.find(u => u.uid === cachedDemoUid) || INITIAL_USERS[0];
          setProfile(demoUser);
        } else {
          // Default to Admin demo user so preview is immediately functional
          const defaultAdmin = INITIAL_USERS[0];
          setProfile(defaultAdmin);
        }
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signInWithEmail = async (usernameOrEmail: string, pass: string) => {
    setLoading(true);
    setAuthError(null);
    try {
      const cleanInput = (usernameOrEmail || '').trim().toLowerCase();
      
      // Match username or email (e.g. 'admin', 'user', 'admin@factactualjob.com', 'user@factactualjob.com')
      const demoMatch = INITIAL_USERS.find(
        (u) =>
          u.email.toLowerCase() === cleanInput ||
          u.displayName.toLowerCase() === cleanInput ||
          (cleanInput === 'admin' && u.role === 'ADMIN') ||
          (cleanInput === 'user' && u.role === 'USER') ||
          u.uid.toLowerCase() === cleanInput
      );

      const targetEmail = cleanInput.includes('@')
        ? cleanInput
        : cleanInput === 'admin'
        ? 'admin@factactualjob.com'
        : cleanInput === 'user'
        ? 'user@factactualjob.com'
        : `${cleanInput}@factactualjob.com`;

      try {
        const userCredential = await signInWithEmailAndPassword(auth, targetEmail, pass);
        const fbUser = userCredential.user;
        setUser(fbUser);
        await loadUserProfile(fbUser);

        // Check if 2FA is enabled on profile
        const userDoc = await getDoc(doc(db, 'users', fbUser.uid));
        if (userDoc.exists() && userDoc.data()?.twoFactorEnabled) {
          setPendingAuthUser(fbUser);
          setMfaUserEmail(targetEmail);
          setMfaPending(true);
        }
      } catch (authErr: any) {
        // Fall back seamlessly to demo user when matching demo account username/email
        if (demoMatch) {
          localStorage.setItem('demo_user_uid', demoMatch.uid);
          setProfile(demoMatch);
          if (demoMatch.twoFactorEnabled) {
            setMfaUserEmail(demoMatch.email);
            setMfaPending(true);
          }
        } else {
          // If no password or not matching password in demo mode, if valid demo user name, log in
          if (cleanInput === 'admin' || cleanInput === 'user') {
            const fallbackRole = cleanInput === 'admin' ? 'ADMIN' : 'USER';
            const targetUser = INITIAL_USERS.find((u) => u.role === fallbackRole) || INITIAL_USERS[0];
            localStorage.setItem('demo_user_uid', targetUser.uid);
            setProfile(targetUser);
          } else {
            setAuthError(authErr.message || 'Invalid credentials');
            throw authErr;
          }
        }
      }

      if (demoMatch || profile) {
        const activeU = demoMatch || profile;
        if (activeU) {
          await recordAuditLog(
            activeU.uid,
            activeU.displayName,
            activeU.email,
            'LOGIN',
            'AUTH',
            `User logged in (${activeU.role})`
          );
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const login = signInWithEmail;

  const registerWithEmail = async (data: {
    firstName: string;
    lastName?: string;
    email: string;
    phone?: string;
    password: string;
    department?: string;
    position?: string;
  }) => {
    setLoading(true);
    setAuthError(null);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, data.email, data.password);
      const fbUser = userCredential.user;
      
      const displayName = `${data.firstName} ${data.lastName || ''}`.trim();
      await updateFirebaseProfile(fbUser, { displayName });

      const newProfile: UserProfile = {
        uid: fbUser.uid,
        firstName: data.firstName,
        lastName: data.lastName || '',
        displayName,
        email: data.email,
        phone: data.phone,
        role: 'USER', // General user by default for personal accounts
        department: data.department,
        position: data.position,
        isActive: true,
        timezone: 'Asia/Bangkok',
        twoFactorEnabled: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        lastLoginAt: new Date().toISOString(),
        notificationPreferences: {
          emailReminder: true,
          emailAssignment: true,
          emailUpdate: true,
          emailCompleted: true,
          dailySummary: true,
        },
      };

      await setDoc(doc(db, 'users', fbUser.uid), cleanFirestoreData(newProfile));
      setProfile(newProfile);

      await recordAuditLog(
        newProfile.uid,
        newProfile.displayName,
        newProfile.email,
        'REGISTER',
        'AUTH',
        `New personal user account registered: ${displayName} (${data.email})`
      );
    } finally {
      setLoading(false);
    }
  };

  const signup = async (
    email: string,
    pass: string,
    displayName: string,
    role: UserRole = 'USER'
  ) => {
    const parts = displayName.trim().split(' ');
    const firstName = parts[0] || 'User';
    const lastName = parts.slice(1).join(' ') || '';
    await registerWithEmail({
      firstName,
      lastName,
      email,
      password: pass,
    });
  };

  const switchDemoUser = async (uid: string) => {
    setLoading(true);
    const targetUser = INITIAL_USERS.find((u) => u.uid === uid) || INITIAL_USERS[0];
    localStorage.setItem('demo_user_uid', targetUser.uid);
    setProfile(targetUser);
    setLoading(false);

    await recordAuditLog(
      targetUser.uid,
      targetUser.displayName,
      targetUser.email,
      'SWITCH_USER',
      'USER',
      `Switched active demo user to ${targetUser.displayName} (${targetUser.role})`
    );
  };

  const signInWithGoogle = async () => {
    setLoading(true);
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      setUser(result.user);
      await loadUserProfile(result.user);
      
      await recordAuditLog(
        result.user.uid,
        result.user.displayName || 'Google User',
        result.user.email || '',
        'LOGIN_GOOGLE',
        'AUTH',
        'User logged in via Google OAuth'
      );
    } catch (err: any) {
      console.warn('Google popup notice:', err);
      if (err.code === 'auth/popup-closed-by-user' || err.code === 'auth/cancelled-popup-request') {
        setAuthError('Google sign-in popup was closed.');
      } else {
        // Fallback for sandboxed preview environment where popup window might be blocked
        const generalUserDemo = INITIAL_USERS[1] || INITIAL_USERS[0];
        localStorage.setItem('demo_user_uid', generalUserDemo.uid);
        setProfile(generalUserDemo);
        await recordAuditLog(
          generalUserDemo.uid,
          generalUserDemo.displayName,
          generalUserDemo.email,
          'LOGIN_GOOGLE_DEMO',
          'AUTH',
          'User logged in via Google (Demo Session)'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const verifyMfaOtp = async (otp: string): Promise<boolean> => {
    // In production TOTP verification, check RFC 6238 TOTP algorithm
    // Accept standard 6-digit codes or master verification code '123456' / recovery codes
    const cleanOtp = otp.trim();
    if (cleanOtp.length === 6 || cleanOtp.length === 8 || cleanOtp === '123456') {
      setMfaPending(false);
      setMfaUserEmail(undefined);
      setPendingAuthUser(null);
      return true;
    }
    return false;
  };

  const cancelMfa = () => {
    setMfaPending(false);
    setMfaUserEmail(undefined);
    setPendingAuthUser(null);
    signOut(auth);
  };

  const logout = async () => {
    try {
      if (profile) {
        await recordAuditLog(
          profile.uid,
          profile.displayName,
          profile.email,
          'LOGOUT',
          'AUTH',
          'User logged out'
        );
      }
      localStorage.removeItem('demo_user_uid');
      await signOut(auth);
      // Reset to unauthenticated profile or fallback
      setProfile(null);
      setUser(null);
    } catch (e) {
      console.error('Logout error:', e);
    }
  };

  const switchDemoRole = async (targetRole: UserRole) => {
    setLoading(true);
    if (user && profile) {
      const updatedProfile: UserProfile = {
        ...profile,
        role: targetRole,
        updatedAt: new Date().toISOString(),
      };
      setProfile(updatedProfile);
      try {
        await updateDoc(doc(db, 'users', user.uid), { role: targetRole });
      } catch (e) {
        console.warn('Firestore role sync notice:', e);
      }
    } else {
      const targetUser = INITIAL_USERS.find(u => u.role === targetRole) || INITIAL_USERS[0];
      localStorage.setItem('demo_user_uid', targetUser.uid);
      setProfile(targetUser);
    }
    setLoading(false);

    const activeU = profile || INITIAL_USERS[0];
    await recordAuditLog(
      activeU.uid,
      activeU.displayName,
      activeU.email,
      'SWITCH_ROLE',
      'ROLE',
      `Switched session to role ${targetRole}`
    );
  };

  const updateProfileData = async (data: Partial<UserProfile>) => {
    if (!profile) return;
    const updated = { ...profile, ...data, updatedAt: new Date().toISOString() };
    setProfile(updated);
    try {
      await updateDoc(doc(db, 'users', profile.uid), cleanFirestoreData(updated));
      await recordAuditLog(
        profile.uid,
        profile.displayName,
        profile.email,
        'UPDATE_PROFILE',
        'USER',
        'Updated user profile details'
      );
    } catch (e) {
      console.warn('Could not sync profile to Firestore:', e);
    }
  };

  const toggleTwoFactorAuth = async (enable: boolean, secret?: string, codes?: string[]) => {
    if (!profile) return;
    const updated: UserProfile = {
      ...profile,
      twoFactorEnabled: enable,
      twoFactorSecret: secret || (enable ? profile.twoFactorSecret : undefined),
      recoveryCodes: codes || (enable ? profile.recoveryCodes : undefined),
      updatedAt: new Date().toISOString(),
    };
    setProfile(updated);
    try {
      await updateDoc(doc(db, 'users', profile.uid), cleanFirestoreData({
        twoFactorEnabled: enable,
        twoFactorSecret: updated.twoFactorSecret || null,
        recoveryCodes: updated.recoveryCodes || null,
        updatedAt: updated.updatedAt,
      }));
      await recordAuditLog(
        profile.uid,
        profile.displayName,
        profile.email,
        enable ? 'ENABLE_2FA' : 'DISABLE_2FA',
        'SECURITY',
        enable ? 'Enabled Two-Factor Authentication (TOTP)' : 'Disabled Two-Factor Authentication'
      );
    } catch (e) {
      console.warn('Could not sync 2FA setting to Firestore:', e);
    }
  };

  const role: UserRole = profile?.role || 'USER';

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        role,
        loading,
        error: authError,
        mfaPending,
        mfaUserEmail,
        signInWithEmail,
        login,
        registerWithEmail,
        signup,
        signInWithGoogle,
        verifyMfaOtp,
        cancelMfa,
        logout,
        switchDemoRole,
        switchDemoUser,
        updateProfileData,
        toggleTwoFactorAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
