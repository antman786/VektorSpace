import { db } from './firebase';
import { collection, getDocs, doc, getDoc, setDoc, deleteDoc, query, orderBy } from 'firebase/firestore';
import type { Song } from './types';

const SONGS_COLLECTION = 'songs';

export async function getSongs(): Promise<Song[]> {
	const q = query(collection(db, SONGS_COLLECTION), orderBy('createdAt', 'desc'));
	const snapshot = await getDocs(q);
	return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as Song);
}

export async function getSong(id: string): Promise<Song | null> {
	const snap = await getDoc(doc(db, SONGS_COLLECTION, id));
	if (!snap.exists()) return null;
	return { id: snap.id, ...snap.data() } as Song;
}

export async function saveSong(song: Omit<Song, 'id' | 'createdAt'> & { id?: string }): Promise<string> {
	const id = song.id || crypto.randomUUID();
	const ref = doc(db, SONGS_COLLECTION, id);
	await setDoc(ref, {
		title: song.title,
		artist: song.artist,
		lyrics: song.lyrics,
		createdAt: Date.now()
	});
	return id;
}

export async function deleteSong(id: string): Promise<void> {
	await deleteDoc(doc(db, SONGS_COLLECTION, id));
}

// Seed data: Luchini AKA (This Is It) by Camp Lo
export const LUCHINI_LYRICS = `This is it what
Camp Lo got the heaters
Black Nostradamus medallion
Rockin Bally's hit the alley of the Bronx
Loungin nonchalant with that Camp Lo swang
Luchini pourin from the sky
Let's get it on tonight
Luck is alive never stressin on the Ave
Shinin and designin fly get mine the Uptown way
Copasetic keep it movin let the people say
You play the vamp get vamped and it's Camp Lo
We're gonna do it like this this this
This is it it it
Camp Lo we do it like this this this
This is it it it
Sparkle Farkle bless the wrist
Diamond cluster on the wrist
Coolie high we certified
Dipped in sin on Lennox Ave
The Bronx river rollin up
Hennessy and gin whats up
Killin em softly up in Harlem
The boulevard of Camp Lo dreams
Nighttime gleamin neon lights
Cadillac DeVille delights
Suede interior we blowin up
Champagne campaign is the lick`.trim();

export async function seedLuchini(): Promise<string> {
	return saveSong({
		title: 'Luchini AKA (This Is It)',
		artist: 'Camp Lo',
		lyrics: LUCHINI_LYRICS
	});
}
