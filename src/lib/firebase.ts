import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getAnalytics, isSupported } from 'firebase/analytics';

const firebaseConfig = {
	apiKey: 'AIzaSyDpCIhEQBmD9YxnBQun8oENHLH_7fe3X7U',
	authDomain: 'vektorspace786.firebaseapp.com',
	projectId: 'vektorspace786',
	storageBucket: 'vektorspace786.firebasestorage.app',
	messagingSenderId: '536978569468',
	appId: '1:536978569468:web:64c0d9aa7aa2d18e213f79',
	measurementId: 'G-JE77VCTLZ7'
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();

// Initialize analytics only in the browser (SvelteKit SSR guard)
export const analytics = isSupported().then((yes) => (yes ? getAnalytics(app) : null));

