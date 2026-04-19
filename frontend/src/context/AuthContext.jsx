import { createContext, useContext, useEffect, useState } from 'react'
import {
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  updateProfile,
} from 'firebase/auth'
import { auth, googleProvider } from '@/services/firebase'
import { firestoreService } from '@/services/firestore'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [userProfile, setUserProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser)
      if (firebaseUser) {
        try {
          const profile = await firestoreService.get('users', firebaseUser.uid)
          setUserProfile(profile)
        } catch {
          setUserProfile(null)
        }
      } else {
        setUserProfile(null)
      }
      setLoading(false)
    })
    return unsubscribe
  }, [])

  const loginWithEmail = (email, password) =>
    signInWithEmailAndPassword(auth, email, password)

  const loginWithGoogle = () =>
    signInWithPopup(auth, googleProvider)

  const register = async (email, password, displayName, role, ngo) => {
    const cred = await createUserWithEmailAndPassword(auth, email, password)
    await updateProfile(cred.user, { displayName })
    await firestoreService.set('users', cred.user.uid, {
      displayName,
      email,
      role: role || 'Volunteer',
      ngoId: ngo || null,
    })
    // Immediately set user profile locally so apps don't have to wait for the next DB fetch
    setUserProfile({
      displayName,
      email,
      role: role || 'Volunteer',
      ngoId: ngo || null,
    })
    return cred
  }

  const logout = () => {
    setUserProfile(null)
    signOut(auth)
  }

  return (
    <AuthContext.Provider value={{ user, userProfile, loading, loginWithEmail, loginWithGoogle, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
