import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, initializeAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore, initializeFirestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
  apiKey: "AIzaSyCZxxxC68DsWJR5wCG9hbhy4DQ6_-NAxEI",
  authDomain: "storkwatch-1cvc1.firebaseapp.com",
  projectId: "storkwatch-1cvc1",
  storageBucket: "storkwatch-1cvc1.firebasestorage.app",
  messagingSenderId: "888323136964",
  appId: "1:888323136964:web:5fe992783522fec73d1891"
};

// Initialize Firebase
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Initialize Auth with AsyncStorage persistence
const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage)
});

// Initialize Firestore
const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
});

export { app, auth, db };