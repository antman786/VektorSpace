import { embedTexts } from './embeddings';

interface RemixOptions {
	lyrics: string;
	seedWord: string;
	apiKey: string;
	vocabularyEmbeddings?: Map<string, number[]>;
	onProgress?: (status: string, pct: number) => void;
}

interface RemixOutput {
	lines: RemixLine[];
	seedWord: string;
}

interface RemixLine {
	original: string;
	remixed: string;
}

// Minimal stop words — only true grammatical glue
const STOP_WORDS = new Set([
	'a', 'an', 'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
	'of', 'with', 'by', 'is', 'it', 'be', 'as', 'do', 'if', 'so',
	'not', 'was', 'are', 'am', 'been', 'has', 'had', 'have',
	'he', 'she', 'we', 'they', 'i', 'you', 'me', 'my', 'your', 'his', 'her',
	'its', 'our', 'their',
	'up', 'out', 'off', 'from', 'into', 'than', 'then',
]);

function tokenize(lyrics: string): string[][] {
	return lyrics
		.split('\n')
		.filter((line) => line.trim().length > 0)
		.map((line) =>
			line
				.trim()
				.split(/\s+/)
				.filter((w) => w.length > 0)
		);
}

// Squared Euclidean distance (lower = closer)
function euclideanDistSq(a: number[], b: number[]): number {
	let sum = 0;
	for (let i = 0; i < a.length; i++) {
		const d = a[i] - b[i];
		sum += d * d;
	}
	return sum;
}

function addVectors(a: number[], b: number[]): number[] {
	return a.map((val, i) => val + b[i]);
}

function subtractVectors(a: number[], b: number[]): number[] {
	return a.map((val, i) => val - b[i]);
}

function cleanWord(word: string): string {
	return word.replace(/[^a-zA-Z'-]/g, '').toLowerCase();
}

function truncateAndNormalize(vec: number[], targetDims: number): number[] {
	const truncated = vec.slice(0, targetDims);
	let mag = 0;
	for (let i = 0; i < truncated.length; i++) mag += truncated[i] * truncated[i];
	mag = Math.sqrt(mag);
	if (mag > 0) {
		for (let i = 0; i < truncated.length; i++) truncated[i] /= mag;
	}
	return truncated;
}

/**
 * VECTOR DISPLACEMENT REMIX
 *
 * V_delta = embed(seed) - embed(anchor)
 *
 * For EVERY word in the song (including slang, proper nouns, everything):
 *   V_new = embed(word) + V_delta
 *   result = nearest_neighbor(V_new) from 20k vocabulary, excluding the original word
 *
 * Every word MUST change. The only exceptions are minimal stop words
 * (a, the, and, is, etc.) that serve as grammatical glue.
 */
export async function remix(options: RemixOptions): Promise<RemixOutput> {
	const { lyrics, seedWord, apiKey, onProgress } = options;

	onProgress?.('Tokenizing lyrics...', 5);
	const lines = tokenize(lyrics);
	const allWords = lines.flat();

	// Collect ALL unique cleaned words (not just content words)
	const uniqueWordsSet = new Set<string>();
	for (const word of allWords) {
		const cleaned = cleanWord(word);
		if (cleaned && cleaned.length > 0) uniqueWordsSet.add(cleaned);
	}
	const uniqueWords = Array.from(uniqueWordsSet);

	// Anchor = first word of the song
	const anchorWord = cleanWord(allWords[0]);
	if (!anchorWord) throw new Error('Could not determine anchor word from lyrics');

	const cleanedSeed = cleanWord(seedWord);

	onProgress?.('Embedding all song words...', 10);

	// Embed ALL unique words from the song + the seed
	const wordsToEmbed = [...uniqueWords];
	if (!wordsToEmbed.includes(cleanedSeed)) {
		wordsToEmbed.push(cleanedSeed);
	}

	// Start with pre-loaded vocabulary
	let vocabMap: Map<string, number[]>;
	let targetDims = 0;

	if (options.vocabularyEmbeddings && options.vocabularyEmbeddings.size > 0) {
		vocabMap = new Map(options.vocabularyEmbeddings);
		const firstVec = vocabMap.values().next().value;
		if (firstVec) targetDims = firstVec.length;

		// Embed any words not already in vocabulary (slang, proper nouns, etc.)
		const missing = wordsToEmbed.filter((w) => !vocabMap.has(w));
		if (missing.length > 0) {
			onProgress?.(`Embedding ${missing.length} song-specific words...`, 20);
			const missingEmbeddings = await embedTexts(missing, apiKey);
			for (let i = 0; i < missing.length; i++) {
				const vec = targetDims > 0 && missingEmbeddings[i].length > targetDims
					? truncateAndNormalize(missingEmbeddings[i], targetDims)
					: missingEmbeddings[i];
				vocabMap.set(missing[i], vec);
			}
		}
	} else {
		onProgress?.(`Embedding ${wordsToEmbed.length} words...`, 15);
		const embeddings = await embedTexts(wordsToEmbed, apiKey);
		vocabMap = new Map<string, number[]>();
		for (let i = 0; i < wordsToEmbed.length; i++) {
			vocabMap.set(wordsToEmbed[i], embeddings[i]);
		}
	}

	onProgress?.('Computing displacement vector...', 45);

	const anchorEmb = vocabMap.get(anchorWord);
	const seedEmb = vocabMap.get(cleanedSeed);
	if (!anchorEmb || !seedEmb) throw new Error('Failed to get anchor or seed embeddings');

	// DEBUG: log key info
	const vocabSize = vocabMap.size;
	const anchorDims = anchorEmb.length;
	const anchorMag = Math.sqrt(anchorEmb.reduce((s, v) => s + v * v, 0));
	const seedMag = Math.sqrt(seedEmb.reduce((s, v) => s + v * v, 0));
	console.log(`[REMIX DEBUG] vocabSize=${vocabSize} anchorWord="${anchorWord}" dims=${anchorDims} anchorMag=${anchorMag.toFixed(4)} seedMag=${seedMag.toFixed(4)}`);
	console.log(`[REMIX DEBUG] anchor[0..4]=${anchorEmb.slice(0, 5).map(v => v.toFixed(4))}`);
	console.log(`[REMIX DEBUG] seed[0..4]=${seedEmb.slice(0, 5).map(v => v.toFixed(4))}`);

	// The one displacement that reshapes everything
	const DISPLACEMENT_SCALE = 3.0;
	const rawDelta = subtractVectors(seedEmb, anchorEmb);
	const vDelta = rawDelta.map(v => v * DISPLACEMENT_SCALE);

	const deltaMag = Math.sqrt(vDelta.reduce((s, v) => s + v * v, 0));
	console.log(`[REMIX DEBUG] deltaMag=${deltaMag.toFixed(4)} scale=${DISPLACEMENT_SCALE}`);

	onProgress?.('Building search index...', 50);

	// Search index = full vocabulary
	const searchWords: string[] = [];
	const searchEmbeddings: number[][] = [];
	for (const [word, emb] of vocabMap) {
		searchWords.push(word);
		searchEmbeddings.push(emb);
	}

	console.log(`[REMIX DEBUG] searchWords=${searchWords.length}`);

	onProgress?.('Building seed cluster blacklist...', 55);

	// PERMANENT BLACKLIST: the seed word and its nearest neighbors
	// are permanently blocked from appearing in output. This prevents
	// the displacement from collapsing everything into "love love love".
	const permanentBlacklist = new Set<string>();
	permanentBlacklist.add(cleanedSeed);

	// Find the 50 nearest neighbors of the seed and blacklist them all
	const SEED_BLACKLIST_SIZE = 50;
	const seedNeighbors: Array<{ w: string; d: number }> = [];
	for (let i = 0; i < searchWords.length; i++) {
		if (searchWords[i] === cleanedSeed) continue;
		seedNeighbors.push({ w: searchWords[i], d: euclideanDistSq(seedEmb, searchEmbeddings[i]) });
	}
	seedNeighbors.sort((a, b) => a.d - b.d);
	for (const n of seedNeighbors.slice(0, SEED_BLACKLIST_SIZE)) {
		permanentBlacklist.add(n.w);
	}
	console.log(`[REMIX DEBUG] Blacklisted ${permanentBlacklist.size} seed-cluster words: ${[...permanentBlacklist].slice(0, 15).join(', ')}...`);

	// SLIDING DEDUP: recently picked words can't be reused for variety
	const recentlyUsed = new Set<string>();
	const recentQueue: string[] = [];
	const RECENT_WINDOW = 20;

	const remixLines: RemixLine[] = [];
	let wordIdx = 0;
	const totalWords = allWords.length;

	for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
		const line = lines[lineIdx];
		const originalLine = line.join(' ');
		const remixedWords: string[] = [];

		for (const word of line) {
			wordIdx++;
			const cleaned = cleanWord(word);

			// Pass through stop words unchanged
			if (!cleaned || STOP_WORDS.has(cleaned)) {
				remixedWords.push(word);
				continue;
			}

			const wordEmb = vocabMap.get(cleaned);
			if (!wordEmb) {
				if (wordIdx <= 10) console.log(`[REMIX DEBUG] word "${cleaned}" NOT in vocabMap`);
				remixedWords.push(word);
				continue;
			}
			if (wordIdx <= 10) console.log(`[REMIX DEBUG] word "${cleaned}" found, emb[0]=${wordEmb[0]?.toFixed(4)}`);

			// V_new = V_original + V_delta
			const vNew = addVectors(wordEmb, vDelta);

			// Find nearest word by Euclidean distance to displaced point
			// Skip: original word, permanent blacklist (seed cluster), recently used
			let bestDist = Infinity;
			let bestWord = '';
			for (let i = 0; i < searchWords.length; i++) {
				if (searchWords[i] === cleaned) continue;
				if (permanentBlacklist.has(searchWords[i])) continue;
				if (recentlyUsed.has(searchWords[i])) continue;

				const dist = euclideanDistSq(vNew, searchEmbeddings[i]);
				if (dist < bestDist) {
					bestDist = dist;
					bestWord = searchWords[i];
				}
			}

			let picked = bestWord || cleaned;

			// Sliding dedup: track recently used words
			recentlyUsed.add(picked);
			recentQueue.push(picked);
			if (recentQueue.length > RECENT_WINDOW) {
				recentlyUsed.delete(recentQueue.shift()!);
			}

			// Preserve original casing
			if (word[0] === word[0].toUpperCase()) {
				picked = picked.charAt(0).toUpperCase() + picked.slice(1);
			}
			if (word === word.toUpperCase() && word.length > 1) {
				picked = picked.toUpperCase();
			}
			remixedWords.push(picked);
		}

		remixLines.push({
			original: originalLine,
			remixed: remixedWords.join(' ')
		});

		const pct = 55 + Math.round((wordIdx / totalWords) * 40);
		onProgress?.(`Remixing ${wordIdx}/${totalWords}...`, Math.min(pct, 95));
	}

	onProgress?.('Done!', 100);

	return {
		lines: remixLines,
		seedWord
	};
}
