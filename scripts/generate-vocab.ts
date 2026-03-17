/**
 * Generate pre-computed vocabulary embeddings.
 *
 * Usage:
 *   npx tsx scripts/generate-vocab.ts <GEMINI_API_KEY>
 *
 * Supports resume via binary progress file.
 *
 * Outputs:
 *   static/vocab.bin
 */

import { writeFileSync, readFileSync, existsSync, unlinkSync } from 'fs';
import { resolve } from 'path';

const API_KEY = process.argv[2];
if (!API_KEY) {
	console.error('Usage: npx tsx scripts/generate-vocab.ts <GEMINI_API_KEY>');
	process.exit(1);
}

const MODEL = 'gemini-embedding-001';
const API_BASE = 'https://generativelanguage.googleapis.com/v1beta';
const BATCH_SIZE = 100;
const RATE_LIMIT = 2500;
const OUTPUT_PATH = resolve(import.meta.dirname, '..', 'static', 'vocab-raw.bin');
const PROGRESS_PATH = resolve(import.meta.dirname, 'progress.bin');
const WORDLIST_PATH = resolve(import.meta.dirname, 'wordlist.txt');

function loadWordList(): string[] {
	if (!existsSync(WORDLIST_PATH)) {
		console.error(`Word list not found at ${WORDLIST_PATH}`);
		process.exit(1);
	}
	const raw = readFileSync(WORDLIST_PATH, 'utf-8');
	return [...new Set(
		raw.split('\n').map((w) => w.trim().toLowerCase()).filter((w) => w.length > 0 && /^[a-z'-]+$/.test(w))
	)];
}

// Binary progress: [uint32 completedWords][uint32 dims][float32[] embeddings]
function loadProgress(expectedDims: number): { completedWords: number; embeddings: number[][] } {
	if (!existsSync(PROGRESS_PATH)) {
		return { completedWords: 0, embeddings: [] };
	}
	const raw = readFileSync(PROGRESS_PATH);
	const ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
	const view = new DataView(ab);
	const completedWords = view.getUint32(0, true);
	const savedDims = view.getUint32(4, true);
	if (savedDims !== expectedDims) {
		console.log(`Progress dims mismatch (${savedDims} vs ${expectedDims}), starting fresh`);
		return { completedWords: 0, embeddings: [] };
	}
	const embeddings: number[][] = [];
	let off = 8;
	for (let i = 0; i < completedWords; i++) {
		const vec: number[] = [];
		for (let j = 0; j < savedDims; j++) {
			vec.push(view.getFloat32(off, true));
			off += 4;
		}
		embeddings.push(vec);
	}
	return { completedWords, embeddings };
}

function saveProgress(embeddings: number[][], dims: number) {
	const count = embeddings.length;
	const ab = new ArrayBuffer(8 + count * dims * 4);
	const view = new DataView(ab);
	view.setUint32(0, count, true);
	view.setUint32(4, dims, true);
	let off = 8;
	for (let i = 0; i < count; i++) {
		for (let j = 0; j < dims; j++) {
			view.setFloat32(off, embeddings[i][j], true);
			off += 4;
		}
	}
	writeFileSync(PROGRESS_PATH, Buffer.from(ab));
}

async function embedBatch(words: string[]): Promise<number[][]> {
	const response = await fetch(
		`${API_BASE}/models/${MODEL}:batchEmbedContents?key=${API_KEY}`,
		{
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				requests: words.map((text) => ({
					model: `models/${MODEL}`,
					content: { parts: [{ text }] }
				}))
			})
		}
	);
	if (!response.ok) {
		const err = await response.text();
		throw new Error(`API error ${response.status}: ${err}`);
	}
	const data = await response.json();
	return data.embeddings.map((e: { values: number[] }) => e.values);
}

function sleep(ms: number): Promise<void> {
	return new Promise((r) => setTimeout(r, ms));
}

async function main() {
	console.log('Loading word list...');
	const words = loadWordList();
	console.log(`${words.length} unique words.`);

	// Detect dims: embed a test word to see what the model returns
	const testEmb = await embedBatch(['test']);
	const DIMS = testEmb[0].length;
	console.log(`Embedding dims: ${DIMS}`);
	const progress = loadProgress(DIMS);
	// Skip test word from quota
	let requestsThisMinute = 1;
	let minuteStart = Date.now();
	const allEmbeddings: number[][] = progress.embeddings;
	const startWord = progress.completedWords;
	const startBatch = Math.floor(startWord / BATCH_SIZE);
	const totalBatches = Math.ceil(words.length / BATCH_SIZE);

	if (startWord > 0) {
		console.log(`Resuming: ${startWord} words done, starting at batch ${startBatch + 1}/${totalBatches}`);
	}

	for (let batchIdx = startBatch; batchIdx < totalBatches; batchIdx++) {
		const i = batchIdx * BATCH_SIZE;
		const batch = words.slice(i, i + BATCH_SIZE);

		// Skip if we already have these embeddings
		if (i + batch.length <= allEmbeddings.length) continue;

		// Rate limiting
		const elapsed = Date.now() - minuteStart;
		if (elapsed >= 60000) {
			requestsThisMinute = 0;
			minuteStart = Date.now();
		}
		if (requestsThisMinute + batch.length > RATE_LIMIT) {
			const waitMs = 60000 - elapsed + 1000;
			process.stdout.write(` [wait ${Math.ceil(waitMs / 1000)}s]`);
			await sleep(waitMs);
			requestsThisMinute = 0;
			minuteStart = Date.now();
		}

		process.stdout.write(`\r${batchIdx + 1}/${totalBatches} (${i + batch.length}/${words.length})...    `);

		let retries = 3;
		while (retries > 0) {
			try {
				const embeddings = await embedBatch(batch);
				allEmbeddings.push(...embeddings);
				requestsThisMinute += batch.length;
				break;
			} catch (err: unknown) {
				retries--;
				const msg = err instanceof Error ? err.message : String(err);
				if (msg.includes('429') && retries > 0) {
					const retryMatch = msg.match(/retry in ([\d.]+)s/i);
					const waitSec = retryMatch ? Math.ceil(parseFloat(retryMatch[1])) + 2 : 15;
					process.stdout.write(` [429 wait ${waitSec}s]`);
					await sleep(waitSec * 1000);
					requestsThisMinute = 0;
					minuteStart = Date.now();
				} else if (retries > 0) {
					process.stdout.write(` [err retry 5s]`);
					await sleep(5000);
				} else {
					saveProgress(allEmbeddings, DIMS);
					console.error(`\nFailed at batch ${batchIdx + 1}: ${msg}`);
					console.error(`Progress saved (${allEmbeddings.length} words). Re-run to resume.`);
					process.exit(1);
				}
			}
		}

		// Save progress every 20 batches
		if ((batchIdx + 1) % 20 === 0) {
			saveProgress(allEmbeddings, DIMS);
			process.stdout.write(' [saved]');
		}
	}

	console.log(`\nDone embedding ${allEmbeddings.length} words.`);

	const dims = allEmbeddings[0].length;

	// Build binary output
	const wordIndexJson = JSON.stringify(words);
	const wordIndexBytes = new TextEncoder().encode(wordIndexJson);
	const headerSize = 8;
	const wordIndexLenSize = 4;
	const wordIndexPadding = (4 - ((headerSize + wordIndexLenSize + wordIndexBytes.length) % 4)) % 4;
	const embeddingsSize = allEmbeddings.length * dims * 4;
	const totalSize = headerSize + wordIndexLenSize + wordIndexBytes.length + wordIndexPadding + embeddingsSize;

	console.log(`${dims} dims, ${(totalSize / 1024 / 1024).toFixed(1)} MB`);

	const buffer = new ArrayBuffer(totalSize);
	const view = new DataView(buffer);
	let offset = 0;

	view.setUint32(offset, allEmbeddings.length, true); offset += 4;
	view.setUint16(offset, dims, true); offset += 2;
	view.setUint16(offset, 0, true); offset += 2;

	view.setUint32(offset, wordIndexBytes.length, true); offset += 4;
	new Uint8Array(buffer, offset, wordIndexBytes.length).set(wordIndexBytes);
	offset += wordIndexBytes.length;

	// Pad to 4-byte alignment for float32
	const padding = (4 - (offset % 4)) % 4;
	offset += padding;

	// Write embeddings using DataView to avoid alignment issues
	for (let i = 0; i < allEmbeddings.length; i++) {
		for (let j = 0; j < dims; j++) {
			view.setFloat32(offset, allEmbeddings[i][j], true);
			offset += 4;
		}
	}

	writeFileSync(OUTPUT_PATH, Buffer.from(buffer));
	console.log(`Written to ${OUTPUT_PATH}`);

	if (existsSync(PROGRESS_PATH)) unlinkSync(PROGRESS_PATH);
	console.log('Complete!');
}

main().catch(console.error);
