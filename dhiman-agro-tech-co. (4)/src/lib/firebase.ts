import { initializeApp, getApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';

// Use environment variables so you can easily connect your own personal Firebase project.
// Configure these in the AI Studio Settings/Secrets panel.
const env = (import.meta as any).env || {};

const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY || "PLACEHOLDER_KEY",
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || "placeholder-project.firebaseapp.com",
  projectId: env.VITE_FIREBASE_PROJECT_ID || "placeholder-project",
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || "placeholder-project.firebasestorage.app",
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || "000000000000",
  appId: env.VITE_FIREBASE_APP_ID || "1:000000000000:web:0000000000000000000000"
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);


