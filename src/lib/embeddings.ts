const EMBEDDING_MODEL = 'gemini-embedding-001';
const API_BASE = 'https://generativelanguage.googleapis.com/v1beta';

export async function embedTexts(texts: string[], apiKey: string): Promise<number[][]> {
	const batchSize = 100;
	const allEmbeddings: number[][] = [];

	for (let i = 0; i < texts.length; i += batchSize) {
		const batch = texts.slice(i, i + batchSize);
		const response = await fetch(
			`${API_BASE}/models/${EMBEDDING_MODEL}:batchEmbedContents?key=${apiKey}`,
			{
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					requests: batch.map((text) => ({
						model: `models/${EMBEDDING_MODEL}`,
						content: { parts: [{ text }] }
					}))
				})
			}
		);

		if (!response.ok) {
			const err = await response.text();
			throw new Error(`Embedding API error: ${response.status} - ${err}`);
		}

		const data = await response.json();
		for (const emb of data.embeddings) {
			allEmbeddings.push(emb.values);
		}
	}

	return allEmbeddings;
}

export async function embedSingle(text: string, apiKey: string): Promise<number[]> {
	const [result] = await embedTexts([text], apiKey);
	return result;
}
