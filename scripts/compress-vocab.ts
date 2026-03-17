/**
 * Compress vocab.bin by truncating dimensions and converting to float16.
 *
 * Usage: npx tsx scripts/compress-vocab.ts [target_dims]
 *
 * Gemini embedding truncation is supported — first N dimensions retain
 * quality for cosine similarity.
 */

import { readFileSync, writeFileSync } from 'fs';
import { resolve } from 'path';

const INPUT = resolve(import.meta.dirname, '..', 'static', 'vocab-raw.bin');
const OUTPUT = resolve(import.meta.dirname, '..', 'static', 'vocab-v5.bin');
const TARGET_DIMS = parseInt(process.argv[2] || '768');

// Float16 encoding
function float32ToFloat16(val: number): number {
	const f32 = new Float32Array(1);
	const u32 = new Uint32Array(f32.buffer);
	f32[0] = val;
	const bits = u32[0];
	const sign = (bits >> 31) & 0x1;
	const exp = (bits >> 23) & 0xff;
	const frac = bits & 0x7fffff;

	if (exp === 0xff) {
		// Inf or NaN
		return (sign << 15) | 0x7c00 | (frac ? 0x200 : 0);
	}
	if (exp === 0) {
		// Zero or subnormal
		return sign << 15;
	}

	let newExp = exp - 127 + 15;
	if (newExp >= 31) {
		return (sign << 15) | 0x7c00; // Inf
	}
	if (newExp <= 0) {
		if (newExp < -10) return sign << 15; // Too small
		const shiftedFrac = (frac | 0x800000) >> (1 - newExp);
		return (sign << 15) | (shiftedFrac >> 13);
	}

	return (sign << 15) | (newExp << 10) | (frac >> 13);
}

function main() {
	console.log(`Reading ${INPUT}...`);
	const raw = readFileSync(INPUT);
	const ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
	const view = new DataView(ab);

	let offset = 0;
	const wordCount = view.getUint32(offset, true); offset += 4;
	const origDims = view.getUint16(offset, true); offset += 2;
	offset += 2; // reserved

	const wordIndexLen = view.getUint32(offset, true); offset += 4;
	const wordIndexBytes = new Uint8Array(ab, offset, wordIndexLen);
	const words: string[] = JSON.parse(new TextDecoder().decode(wordIndexBytes));
	offset += wordIndexLen;

	// Skip padding to 4-byte alignment (matches generate script)
	const padding = (4 - (offset % 4)) % 4;
	offset += padding;

	console.log(`${wordCount} words, ${origDims} dims (pad=${padding})`);
	console.log(`Truncating to ${TARGET_DIMS} dims, float16`);

	const dims = Math.min(TARGET_DIMS, origDims);

	// Read embeddings: truncate and normalize (required for float16 range)
	const truncated: number[][] = [];
	for (let i = 0; i < wordCount; i++) {
		const vec: number[] = [];
		for (let j = 0; j < dims; j++) {
			vec.push(view.getFloat32(offset + j * 4, true));
		}
		// Normalize to unit length so values fit in float16 range
		let mag = 0;
		for (let j = 0; j < dims; j++) mag += vec[j] * vec[j];
		mag = Math.sqrt(mag);
		if (mag > 0) {
			for (let j = 0; j < dims; j++) vec[j] /= mag;
		}
		truncated.push(vec);
		offset += origDims * 4;
	}

	// Build output with float16
	const wordIndexJsonBytes = new TextEncoder().encode(JSON.stringify(words));
	const headerSize = 8;
	const wordIndexLenSize = 4;
	const embeddingsSize = wordCount * dims * 2; // float16 = 2 bytes
	const totalSize = headerSize + wordIndexLenSize + wordIndexJsonBytes.length + embeddingsSize;

	console.log(`Output: ${(totalSize / 1024 / 1024).toFixed(1)} MB`);

	const outBuf = new ArrayBuffer(totalSize);
	const outView = new DataView(outBuf);
	let outOffset = 0;

	// Header - use reserved field to indicate float16
	outView.setUint32(outOffset, wordCount, true); outOffset += 4;
	outView.setUint16(outOffset, dims, true); outOffset += 2;
	outView.setUint16(outOffset, 1, true); outOffset += 2; // 1 = float16

	outView.setUint32(outOffset, wordIndexJsonBytes.length, true); outOffset += 4;
	new Uint8Array(outBuf, outOffset, wordIndexJsonBytes.length).set(wordIndexJsonBytes);
	outOffset += wordIndexJsonBytes.length;

	// Write float16 embeddings
	for (let i = 0; i < wordCount; i++) {
		for (let j = 0; j < dims; j++) {
			outView.setUint16(outOffset, float32ToFloat16(truncated[i][j]), true);
			outOffset += 2;
		}
	}

	writeFileSync(OUTPUT, Buffer.from(outBuf));
	console.log(`Written to ${OUTPUT}`);
}

main();
