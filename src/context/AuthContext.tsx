import React, { createContext, useContext, useState, useEffect } from "react";
import { 
  User, 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword
} from "firebase/auth";
import { doc, getDoc, setDoc, updateDoc, increment } from "firebase/firestore";
import { auth, googleProvider, db } from "../services/firebase";
import { UserProfile } from "../types";
import { handleFirestoreError, OperationType } from "../utils/firebaseError";

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isAuthority: boolean;
  authorityDepartment: string | null;
  loginWithGoogle: () => Promise<void>;
  loginAsGuest: (name?: string) => Promise<void>;
  loginAsAuthority: (department: string, name: string) => Promise<void>;
  logout: () => Promise<void>;
  addPoints: (amount: number) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isAuthority, setIsAuthority] = useState<boolean>(() => {
    return localStorage.getItem("isAuthority") === "true";
  });
  const [authorityDepartment, setAuthorityDepartment] = useState<string | null>(() => {
    return localStorage.getItem("authorityDepartment");
  });
  const [loading, setLoading] = useState(true);

  // Sync profile data from Firestore when user changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      // If we already have a custom guest or authority session in local storage, don't clear it
      const cachedIsAuth = localStorage.getItem("isAuthority") === "true";
      const cachedDept = localStorage.getItem("authorityDepartment");
      
      if (cachedIsAuth && cachedDept) {
        const authId = "authority_" + cachedDept.toLowerCase().replace(/[^a-z0-9]/g, "_");
        const cachedName = localStorage.getItem("authorityName") || `Officer (${cachedDept})`;
        const mockUser = {
          uid: authId,
          email: `${authId}@communityhero.org`,
          displayName: cachedName,
          photoURL: `https://api.dicebear.com/7.x/identicon/svg?seed=${authId}`,
          emailVerified: true,
          metadata: {},
          providerData: [],
        } as unknown as User;
        
        setUser(mockUser);
        setIsAuthority(true);
        setAuthorityDepartment(cachedDept);
        
        // Sync local profile state
        const userRef = doc(db, "users", authId);
        try {
          const snap = await getDoc(userRef);
          if (snap.exists()) {
            setProfile(snap.data() as UserProfile);
          } else {
            const newProfile: UserProfile = {
              uid: authId,
              email: mockUser.email!,
              displayName: mockUser.displayName!,
              photoURL: mockUser.photoURL || undefined,
              points: 500,
              createdAt: new Date().toISOString()
            };
            await setDoc(userRef, newProfile);
            setProfile(newProfile);
          }
        } catch (e) {
          console.warn("Error reading authority profile from db", e);
        }
        setLoading(false);
        return;
      }

      // Check for regular guest session
      const cachedGuestId = localStorage.getItem("guestId");
      if (cachedGuestId) {
        const cachedGuestName = localStorage.getItem("guestName") || "Guest Volunteer";
        const mockUser = {
          uid: cachedGuestId,
          email: `${cachedGuestId}@communityhero.org`,
          displayName: cachedGuestName,
          photoURL: `https://api.dicebear.com/7.x/bottts/svg?seed=${cachedGuestId}`,
          emailVerified: true,
          metadata: {},
          providerData: [],
        } as unknown as User;
        setUser(mockUser);
        
        // Sync profile
        const userRef = doc(db, "users", cachedGuestId);
        try {
          const snap = await getDoc(userRef);
          if (snap.exists()) {
            setProfile(snap.data() as UserProfile);
          } else {
            const newProfile: UserProfile = {
              uid: cachedGuestId,
              email: mockUser.email!,
              displayName: mockUser.displayName!,
              photoURL: mockUser.photoURL || undefined,
              points: 100,
              createdAt: new Date().toISOString()
            };
            await setDoc(userRef, newProfile);
            setProfile(newProfile);
          }
        } catch (e) {
          console.warn("Error syncing guest profile", e);
        }
        setLoading(false);
        return;
      }

      setUser(currentUser);
      if (currentUser) {
        await syncUserProfile(currentUser);
      } else {
        setProfile(null);
        setLoading(false);
      }
    });
    return unsubscribe;
  }, []);

  const syncUserProfile = async (firebaseUser: User) => {
    try {
      const userRef = doc(db, "users", firebaseUser.uid);
      let userSnap;
      try {
        userSnap = await getDoc(userRef);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${firebaseUser.uid}`);
        return;
      }

      if (userSnap.exists()) {
        setProfile(userSnap.data() as UserProfile);
      } else {
        const newProfile: UserProfile = {
          uid: firebaseUser.uid,
          email: firebaseUser.email || `${firebaseUser.uid}@communityhero.org`,
          displayName: firebaseUser.displayName || "Civic Hero",
          photoURL: firebaseUser.photoURL || undefined,
          points: 100, // starting gift
          createdAt: new Date().toISOString()
        };
        try {
          await setDoc(userRef, newProfile);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `users/${firebaseUser.uid}`);
        }
        setProfile(newProfile);

        // Seed leaderboard entry as well
        try {
          await setDoc(doc(db, "leaderboard", firebaseUser.uid), {
            uid: firebaseUser.uid,
            displayName: newProfile.displayName,
            photoURL: newProfile.photoURL || null,
            points: newProfile.points
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `leaderboard/${firebaseUser.uid}`);
        }
      }
    } catch (e) {
      console.error("Error syncing profile:", e);
    } finally {
      setLoading(false);
    }
  };

  const loginWithGoogle = async () => {
    try {
      setLoading(true);
      await signInWithPopup(auth, googleProvider);
    } catch (error: any) {
      console.error("Google Auth Error, attempting fallback", error);
      // Fallback: If in iframe and blocked, we can sign in as guest or raise a toast
      throw error;
    }
  };

  const loginAsGuest = async (name: string = "Volunteer Hero") => {
    setLoading(true);
    const guestId = "guest_" + Math.random().toString(36).substr(2, 9);
    
    const mockUser = {
      uid: guestId,
      email: `${guestId}@communityhero.org`,
      displayName: name,
      photoURL: `https://api.dicebear.com/7.x/bottts/svg?seed=${guestId}`,
      emailVerified: true,
      metadata: {},
      providerData: [],
    } as unknown as User;

    setUser(mockUser);
    localStorage.setItem("guestId", guestId);
    localStorage.setItem("guestName", name);
    
    const newProfile: UserProfile = {
      uid: guestId,
      email: mockUser.email!,
      displayName: mockUser.displayName!,
      photoURL: mockUser.photoURL || undefined,
      points: 100,
      createdAt: new Date().toISOString()
    };

    // Attempt to write to database
    try {
      try {
        await setDoc(doc(db, "users", guestId), newProfile);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${guestId}`);
      }
      try {
        await setDoc(doc(db, "leaderboard", guestId), {
          uid: guestId,
          displayName: newProfile.displayName,
          photoURL: newProfile.photoURL || null,
          points: newProfile.points
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `leaderboard/${guestId}`);
      }
    } catch (e) {
      console.warn("Could not save guest to remote database, using memory-only guest", e);
    }
    
    setProfile(newProfile);
    setLoading(false);
  };

  const loginAsAuthority = async (department: string, name: string) => {
    setLoading(true);
    const authId = "authority_" + department.toLowerCase().replace(/[^a-z0-9]/g, "_");
    
    const mockUser = {
      uid: authId,
      email: `${authId}@communityhero.org`,
      displayName: name,
      photoURL: `https://api.dicebear.com/7.x/identicon/svg?seed=${authId}`,
      emailVerified: true,
      metadata: {},
      providerData: [],
    } as unknown as User;

    setUser(mockUser);
    setIsAuthority(true);
    setAuthorityDepartment(department);
    
    localStorage.setItem("isAuthority", "true");
    localStorage.setItem("authorityDepartment", department);
    localStorage.setItem("authorityName", name);

    const newProfile: UserProfile = {
      uid: authId,
      email: mockUser.email!,
      displayName: mockUser.displayName!,
      photoURL: mockUser.photoURL || undefined,
      points: 500, // Authorities start with more points for coordinating
      createdAt: new Date().toISOString()
    };

    try {
      await setDoc(doc(db, "users", authId), newProfile);
    } catch (e) {
      console.warn("Could not save authority profile to database", e);
    }

    setProfile(newProfile);
    setLoading(false);
  };

  const logout = async () => {
    localStorage.removeItem("isAuthority");
    localStorage.removeItem("authorityDepartment");
    localStorage.removeItem("authorityName");
    localStorage.removeItem("guestId");
    localStorage.removeItem("guestName");
    setIsAuthority(false);
    setAuthorityDepartment(null);
    setProfile(null);
    setUser(null);
    
    try {
      await signOut(auth);
    } catch (e) {
      console.warn("Google signOut failed or no active session:", e);
    }
  };

  const addPoints = async (amount: number) => {
    if (!profile || !user) return;
    try {
      const userRef = doc(db, "users", user.uid);
      try {
        await updateDoc(userRef, {
          points: increment(amount)
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
      }
      
      // Update local state
      setProfile(prev => prev ? { ...prev, points: prev.points + amount } : null);

      // Also update leaderboard
      try {
        await setDoc(doc(db, "leaderboard", user.uid), {
          uid: user.uid,
          displayName: profile.displayName,
          photoURL: profile.photoURL || null,
          points: profile.points + amount
        }, { merge: true });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `leaderboard/${user.uid}`);
      }

    } catch (e) {
      console.error("Error adding points:", e);
    }
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      profile, 
      loading, 
      isAuthority,
      authorityDepartment,
      loginWithGoogle, 
      loginAsGuest,
      loginAsAuthority,
      logout,
      addPoints
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
