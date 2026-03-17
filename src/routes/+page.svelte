<script lang="ts">
	import { onMount } from "svelte";
	import { user, userProfile } from "$lib/stores/auth";
	import { getSongs } from "$lib/songs";
	import { remix } from "$lib/remix-engine";
	import { loadVocabulary, vocabToMap } from "$lib/vocabulary";
	import type { Song } from "$lib/types";

	let songs = $state<Song[]>([]);
	let selectedSongId = $state("");
	let seedWord = $state("");
	let apiKey = $state("");
	let useSessionKey = $state(false);

	let isLoading = $state(false);
	let progressStatus = $state("");
	let progressPct = $state(0);
	let error = $state("");

	let remixResult = $state<{
		lines: Array<{ original: string; remixed: string }>;
		seedWord: string;
	} | null>(null);

	onMount(async () => {
		const loaded = await getSongs();
		songs = loaded;
		if (loaded.length > 0) {
			selectedSongId = loaded[0].id;
		}
	});

	function getEffectiveApiKey(): string {
		if (useSessionKey && apiKey) return apiKey;
		if ($userProfile?.geminiApiKey) return $userProfile.geminiApiKey;
		return apiKey;
	}

	async function handleRemix() {
		const key = getEffectiveApiKey();
		if (!key) {
			error = "Please provide a Google AI API key.";
			return;
		}
		if (!seedWord.trim()) {
			error = "Please enter a seed word.";
			return;
		}
		const song = songs.find((s) => s.id === selectedSongId);
		if (!song) {
			error = "Please select a song.";
			return;
		}

		error = "";
		isLoading = true;
		remixResult = null;

		try {
			// Load pre-computed vocabulary (from cache or static binary)
			progressStatus = "Loading vocabulary...";
			progressPct = 5;
			const vocab = await loadVocabulary((msg) => {
				progressStatus = msg;
			});
			progressPct = 15;

			const vocabMap = vocabToMap(vocab);
			progressStatus = `Vocabulary ready (${vocab.words.length} words)`;

			remixResult = await remix({
				lyrics: song.lyrics,
				seedWord: seedWord.trim(),
				apiKey: key,
				vocabularyEmbeddings: vocabMap,
				onProgress: (status, pct) => {
					progressStatus = status;
					progressPct = pct;
				},
			});
		} catch (e: unknown) {
			error = e instanceof Error ? e.message : "Remix failed";
		} finally {
			isLoading = false;
		}
	}
</script>

<svelte:head>
	<title>VektorSpace - Remix Engine</title>
</svelte:head>

<div class="remix-page">
	<div class="hero">
		<h1>Vector-Lyric Remix Engine</h1>
		<p class="subtitle">
			Map the semantic trajectory of a song and transpose it onto a new
			dimension.
		</p>
	</div>

	<div class="controls">
		<div class="control-group">
			<label for="song-select">Song</label>
			<select id="song-select" bind:value={selectedSongId} class="input">
				{#each songs as song}
					<option value={song.id}>{song.artist} - {song.title}</option
					>
				{/each}
				{#if songs.length === 0}
					<option value="" disabled
						>No songs loaded. Add one in Portal.</option
					>
				{/if}
			</select>
		</div>

		<div class="control-group">
			<label for="seed-word">Seed Word</label>
			<input
				id="seed-word"
				type="text"
				bind:value={seedWord}
				placeholder="Enter a word to shift the semantic space..."
				class="input"
			/>
			<span class="hint"
				>The displacement vector from the song's anchor to this word
				reshapes every lyric.</span
			>
		</div>

		{#if !$userProfile?.geminiApiKey}
			<div class="control-group">
				<label for="api-key">Google AI API Key</label>
				<input
					id="api-key"
					type="password"
					bind:value={apiKey}
					placeholder="From aistudio.google.com"
					class="input"
				/>
				<span class="hint">
					{#if $user}
						Or <a href="/settings">save your key</a> to your account.
					{:else}
						<a href="/settings">Sign in</a> to save your key for future
						sessions.
					{/if}
				</span>
			</div>
		{:else}
			<div class="control-group key-status">
				<span class="key-badge">API Key saved</span>
				<label class="toggle-label">
					<input type="checkbox" bind:checked={useSessionKey} />
					Use a different key for this session
				</label>
				{#if useSessionKey}
					<input
						type="password"
						bind:value={apiKey}
						placeholder="Session API key"
						class="input"
					/>
				{/if}
			</div>
		{/if}

		<button
			class="btn btn-accent btn-remix"
			onclick={handleRemix}
			disabled={isLoading}
		>
			{#if isLoading}
				Remixing...
			{:else}
				Remix
			{/if}
		</button>

		{#if isLoading}
			<div class="progress">
				<div class="progress-bar" style="width: {progressPct}%"></div>
				<span class="progress-text">{progressStatus}</span>
			</div>
		{/if}

		{#if error}
			<div class="error-msg">{error}</div>
		{/if}
	</div>

	{#if remixResult}
		<div class="results">
			<h2>
				Remixed with seed: <span class="seed-highlight"
					>{remixResult.seedWord}</span
				>
			</h2>
			<div class="lyrics-comparison">
				<div class="lyrics-col">
					<h3>Original</h3>
					{#each remixResult.lines as line}
						<p class="lyric-line original">{line.original}</p>
					{/each}
				</div>
				<div class="lyrics-col">
					<h3>Remixed</h3>
					{#each remixResult.lines as line}
						<p class="lyric-line remixed">{line.remixed}</p>
					{/each}
				</div>
			</div>
		</div>
	{/if}
</div>

<style>
	.remix-page {
		max-width: 900px;
		margin: 0 auto;
	}

	.hero {
		text-align: center;
		margin-bottom: 2.5rem;
	}

	.hero h1 {
		font-family: var(--font-mono);
		font-size: 1.75rem;
		margin-bottom: 0.5rem;
	}

	.subtitle {
		color: var(--text-dim);
		font-size: 0.95rem;
	}

	.controls {
		background: var(--bg-card);
		border: 1px solid var(--border);
		border-radius: 0.75rem;
		padding: 1.5rem;
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	.control-group {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
	}

	.control-group label {
		font-size: 0.8rem;
		font-weight: 600;
		color: var(--text-dim);
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}

	:global(.input) {
		background: var(--bg-input);
		border: 1px solid var(--border);
		border-radius: 0.5rem;
		padding: 0.6rem 0.75rem;
		color: var(--text);
		font-size: 0.9rem;
		outline: none;
		transition: border-color 0.2s;
	}

	:global(.input:focus) {
		border-color: var(--accent);
	}

	.hint {
		font-size: 0.75rem;
		color: var(--text-dim);
	}

	.key-status {
		gap: 0.5rem;
	}

	.key-badge {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		font-size: 0.8rem;
		color: var(--success);
	}

	.toggle-label {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-size: 0.8rem;
		color: var(--text-dim);
		cursor: pointer;
		text-transform: none;
		font-weight: 400;
		letter-spacing: 0;
	}

	.btn-remix {
		padding: 0.75rem 2rem;
		font-size: 1rem;
		font-weight: 600;
		font-family: var(--font-mono);
	}

	.progress {
		position: relative;
		height: 28px;
		background: var(--bg-input);
		border-radius: 0.5rem;
		overflow: hidden;
	}

	.progress-bar {
		position: absolute;
		top: 0;
		left: 0;
		height: 100%;
		background: linear-gradient(90deg, var(--accent-dim), var(--accent));
		transition: width 0.3s;
	}

	.progress-text {
		position: relative;
		z-index: 1;
		display: flex;
		align-items: center;
		height: 100%;
		padding: 0 0.75rem;
		font-size: 0.75rem;
		font-family: var(--font-mono);
		color: var(--text);
	}

	.error-msg {
		color: var(--error);
		font-size: 0.85rem;
		padding: 0.5rem 0.75rem;
		background: rgba(239, 68, 68, 0.1);
		border-radius: 0.5rem;
		border: 1px solid rgba(239, 68, 68, 0.2);
	}

	.results {
		margin-top: 2rem;
	}

	.results h2 {
		font-family: var(--font-mono);
		font-size: 1.1rem;
		margin-bottom: 1rem;
	}

	.seed-highlight {
		color: var(--accent-glow);
	}

	.lyrics-comparison {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1.5rem;
	}

	.lyrics-col h3 {
		font-size: 0.8rem;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--text-dim);
		margin-bottom: 0.75rem;
		padding-bottom: 0.5rem;
		border-bottom: 1px solid var(--border);
	}

	.lyric-line {
		font-size: 0.85rem;
		line-height: 1.8;
		font-family: var(--font-mono);
	}

	.lyric-line.original {
		color: var(--text-dim);
	}

	.lyric-line.remixed {
		color: var(--accent-glow);
	}

	@media (max-width: 640px) {
		.lyrics-comparison {
			grid-template-columns: 1fr;
		}
	}
</style>
