import { writable, derived } from 'svelte/store';
import { auth, googleProvider, db } from '$lib/firebase';
import { signInWithPopup, signOut as firebaseSignOut, onAuthStateChanged, type User } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { getFunctions, httpsCallable } from 'firebase/functions';
import type { UserProfile } from '$lib/types';

export const user = writable<User | null>(null);
export const userProfile = writable<UserProfile | null>(null);
export const isAdmin = writable(false);
export const authLoading = writable(true);
export const isSignedIn = derived(user, ($user) => $user !== null);

let unsubscribe: (() => void) | null = null;

export function initAuth() {
	if (unsubscribe) return;
	unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
		user.set(firebaseUser);
		if (firebaseUser) {
			await loadOrCreateProfile(firebaseUser);
			await checkAdminStatus(firebaseUser);
		} else {
			userProfile.set(null);
			isAdmin.set(false);
		}
		authLoading.set(false);
	});
}

async function loadOrCreateProfile(firebaseUser: User) {
	const ref = doc(db, 'users', firebaseUser.uid);
	const snap = await getDoc(ref);
	if (snap.exists()) {
		userProfile.set(snap.data() as UserProfile);
	} else {
		const profile: UserProfile = {
			uid: firebaseUser.uid,
			email: firebaseUser.email || '',
			displayName: firebaseUser.displayName,
			photoURL: firebaseUser.photoURL,
			createdAt: Date.now()
		};
		await setDoc(ref, profile);
		userProfile.set(profile);
	}
}

async function checkAdminStatus(firebaseUser: User) {
	const tokenResult = await firebaseUser.getIdTokenResult();
	isAdmin.set(tokenResult.claims.admin === true);
}

export async function signInWithGoogle() {
	await signInWithPopup(auth, googleProvider);
}

export async function signOut() {
	await firebaseSignOut(auth);
}

export async function claimAdmin(): Promise<boolean> {
	const functions = getFunctions();
	const setAdminFn = httpsCallable(functions, 'setAdmin');
	try {
		await setAdminFn({});
		// Force token refresh to pick up new claims
		const currentUser = auth.currentUser;
		if (currentUser) {
			await currentUser.getIdToken(true);
			await checkAdminStatus(currentUser);
		}
		return true;
	} catch {
		return false;
	}
}

export async function saveApiKey(apiKey: string) {
	const u = auth.currentUser;
	if (!u) return;
	const ref = doc(db, 'users', u.uid);
	await setDoc(ref, { geminiApiKey: apiKey }, { merge: true });
	userProfile.update((p) => (p ? { ...p, geminiApiKey: apiKey } : p));
}

export async function removeApiKey() {
	const u = auth.currentUser;
	if (!u) return;
	const ref = doc(db, 'users', u.uid);
	await setDoc(ref, { geminiApiKey: '' }, { merge: true });
	userProfile.update((p) => {
		if (!p) return p;
		const { geminiApiKey: _, ...rest } = p;
		return rest as UserProfile;
	});
}
