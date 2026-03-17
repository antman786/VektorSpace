function float16ToFloat32(h: number): number {
	const sign = (h >> 15) & 0x1;
	const exp = (h >> 10) & 0x1f;
	const frac = h & 0x3ff;

	if (exp === 0) {
		if (frac === 0) return sign ? -0 : 0;
		// Subnormal
		let val = frac / 1024;
		val *= Math.pow(2, -14);
		return sign ? -val : val;
	}
	if (exp === 0x1f) {
		return frac ? NaN : (sign ? -Infinity : Infinity);
	}

	const val = Math.pow(2, exp - 15) * (1 + frac / 1024);
	return sign ? -val : val;
}

const DB_NAME = 'vektorspace-vocab';
const STORE_NAME = 'embeddings';
const DB_VERSION = 3;
const VOCAB_URL = '/vocab-v5.bin';

function openDB(): Promise<IDBDatabase> {
	return new Promise((resolve, reject) => {
		const request = indexedDB.open(DB_NAME, DB_VERSION);
		request.onerror = () => reject(request.error);
		request.onsuccess = () => resolve(request.result);
		request.onupgradeneeded = () => {
			const db = request.result;
			if (!db.objectStoreNames.contains(STORE_NAME)) {
				db.createObjectStore(STORE_NAME);
			}
		};
	});
}

export interface VocabData {
	words: string[];
	embeddings: Float32Array;
	dims: number;
}

export async function getCachedVocabulary(): Promise<VocabData | null> {
	try {
		const db = await openDB();
		return new Promise((resolve, reject) => {
			const tx = db.transaction(STORE_NAME, 'readonly');
			const store = tx.objectStore(STORE_NAME);
			const request = store.get('vocab-v5');
			request.onerror = () => reject(request.error);
			request.onsuccess = () => {
				if (request.result) {
					resolve(request.result as VocabData);
				} else {
					resolve(null);
				}
			};
		});
	} catch {
		return null;
	}
}

async function cacheVocabulary(vocab: VocabData): Promise<void> {
	try {
		const db = await openDB();
		return new Promise((resolve, reject) => {
			const tx = db.transaction(STORE_NAME, 'readwrite');
			const store = tx.objectStore(STORE_NAME);
			const request = store.put(vocab, 'vocab-v5');
			request.onerror = () => reject(request.error);
			request.onsuccess = () => resolve();
		});
	} catch {
		// Silently fail
	}
}

export async function clearVocabularyCache(): Promise<void> {
	try {
		const db = await openDB();
		return new Promise((resolve, reject) => {
			const tx = db.transaction(STORE_NAME, 'readwrite');
			const store = tx.objectStore(STORE_NAME);
			const request = store.clear();
			request.onerror = () => reject(request.error);
			request.onsuccess = () => resolve();
		});
	} catch {
		// Silently fail
	}
}

/**
 * Load the pre-computed vocabulary from the binary file.
 * Checks IndexedDB cache first, then fetches from the static asset.
 */
export async function loadVocabulary(
	onProgress?: (msg: string) => void
): Promise<VocabData> {
	// Check cache first
	const cached = await getCachedVocabulary();
	if (cached && cached.words.length > 1000) {
		onProgress?.(`Loaded ${cached.words.length} words from cache`);
		return cached;
	}

	onProgress?.('Downloading vocabulary...');

	const response = await fetch(VOCAB_URL);
	if (!response.ok) {
		throw new Error(`Failed to load vocabulary: ${response.status}`);
	}

	const buffer = await response.arrayBuffer();
	const view = new DataView(buffer);
	let offset = 0;

	// Header
	const wordCount = view.getUint32(offset, true); offset += 4;
	const dims = view.getUint16(offset, true); offset += 2;
	const format = view.getUint16(offset, true); offset += 2; // 0=float32, 1=float16

	// Word index
	const wordIndexLen = view.getUint32(offset, true); offset += 4;
	const wordIndexBytes = new Uint8Array(buffer, offset, wordIndexLen);
	const words: string[] = JSON.parse(new TextDecoder().decode(wordIndexBytes));
	offset += wordIndexLen;

	// Embeddings
	let embeddings: Float32Array;
	if (format === 1) {
		// float16 — decode to float32
		embeddings = new Float32Array(wordCount * dims);
		for (let i = 0; i < wordCount * dims; i++) {
			embeddings[i] = float16ToFloat32(view.getUint16(offset, true));
			offset += 2;
		}
	} else {
		embeddings = new Float32Array(buffer, offset, wordCount * dims);
	}

	onProgress?.(`Loaded ${wordCount} words (${dims}d)`);

	const vocab: VocabData = { words, embeddings, dims };

	// Cache for next time
	await cacheVocabulary(vocab);

	return vocab;
}

/**
 * Build a Map<word, number[]> from the binary vocab data.
 * This is used by the remix engine for nearest-neighbor search.
 */
export function vocabToMap(vocab: VocabData): Map<string, number[]> {
	const map = new Map<string, number[]>();
	for (let i = 0; i < vocab.words.length; i++) {
		const start = i * vocab.dims;
		const vec = Array.from(vocab.embeddings.slice(start, start + vocab.dims));
		map.set(vocab.words[i], vec);
	}
	return map;
}
