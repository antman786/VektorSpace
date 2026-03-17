export interface Song {
	id: string;
	title: string;
	artist: string;
	lyrics: string;
	createdAt: number;
}

export interface UserProfile {
	uid: string;
	email: string;
	displayName: string | null;
	photoURL: string | null;
	geminiApiKey?: string;
	createdAt: number;
}

export interface RemixResult {
	originalWords: string[];
	remixedWords: string[];
	seedWord: string;
	songTitle: string;
}

export interface EmbeddingResponse {
	embedding: {
		values: number[];
	};
}

export interface BatchEmbeddingResponse {
	embeddings: Array<{
		values: number[];
	}>;
}
