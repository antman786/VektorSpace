<script lang="ts">
	import { onMount } from 'svelte';
	import { user, isAdmin, claimAdmin, signInWithGoogle } from '$lib/stores/auth';
	import { getSongs, saveSong, deleteSong, seedLuchini } from '$lib/songs';
	import type { Song } from '$lib/types';

	let claimingAdmin = $state(false);
	let claimError = $state('');

	async function handleClaimAdmin() {
		claimingAdmin = true;
		claimError = '';
		const success = await claimAdmin();
		if (!success) {
			claimError = 'Failed — an admin already exists. Ask them to promote you.';
		}
		claimingAdmin = false;
	}

	let songs = $state<Song[]>([]);
	let loading = $state(true);

	// Form state
	let editingId = $state<string | null>(null);
	let title = $state('');
	let artist = $state('');
	let lyrics = $state('');
	let saving = $state(false);
	let formError = $state('');

	onMount(async () => {
		await loadSongs();
	});

	async function loadSongs() {
		loading = true;
		songs = await getSongs();
		loading = false;
	}

	function startNew() {
		editingId = null;
		title = '';
		artist = '';
		lyrics = '';
		formError = '';
	}

	function startEdit(song: Song) {
		editingId = song.id;
		title = song.title;
		artist = song.artist;
		lyrics = song.lyrics;
		formError = '';
	}

	function cancelEdit() {
		editingId = null;
		title = '';
		artist = '';
		lyrics = '';
		formError = '';
	}

	let showForm = $state(false);

	async function handleSubmit() {
		if (!title.trim() || !artist.trim() || !lyrics.trim()) {
			formError = 'All fields are required.';
			return;
		}
		saving = true;
		formError = '';
		try {
			await saveSong({
				id: editingId || undefined,
				title: title.trim(),
				artist: artist.trim(),
				lyrics: lyrics.trim()
			});
			showForm = false;
			cancelEdit();
			await loadSongs();
		} catch (e: unknown) {
			formError = e instanceof Error ? e.message : 'Failed to save';
		} finally {
			saving = false;
		}
	}

	async function handleDelete(id: string) {
		if (!confirm('Delete this song?')) return;
		await deleteSong(id);
		await loadSongs();
	}

	async function handleSeedLuchini() {
		saving = true;
		try {
			await seedLuchini();
			await loadSongs();
		} catch (e: unknown) {
			formError = e instanceof Error ? e.message : 'Failed to seed';
		} finally {
			saving = false;
		}
	}
</script>

<svelte:head>
	<title>VektorSpace - Portal</title>
</svelte:head>

<div class="portal">
	<div class="portal-header">
		<h1>Song Portal</h1>
		{#if $isAdmin}
			<div class="portal-actions">
				{#if songs.length === 0 && !loading}
					<button class="btn btn-accent" onclick={handleSeedLuchini} disabled={saving}>
						Seed Luchini
					</button>
				{/if}
				<button class="btn btn-accent" onclick={() => { startNew(); showForm = true; }}>
					Add Song
				</button>
			</div>
		{/if}
	</div>

	{#if !$user}
		<div class="notice">
			<p>Sign in to manage songs. Anyone can view and remix.</p>
			<button class="btn btn-accent btn-sm" style="margin-top: 0.5rem" onclick={signInWithGoogle}>Sign In with Google</button>
		</div>
	{:else if !$isAdmin}
		<div class="notice">
			<p>You're signed in but not an admin. If you're the first user, claim admin access below.</p>
			<button class="btn btn-accent btn-sm" style="margin-top: 0.5rem" onclick={handleClaimAdmin} disabled={claimingAdmin}>
				{claimingAdmin ? 'Claiming...' : 'Claim Admin'}
			</button>
			{#if claimError}
				<p class="claim-error">{claimError}</p>
			{/if}
		</div>
	{/if}

	{#if showForm}
		<div class="song-form">
			<h2>{editingId ? 'Edit Song' : 'Add Song'}</h2>
			<div class="form-row">
				<div class="form-group">
					<label for="song-title">Title</label>
					<input id="song-title" type="text" bind:value={title} class="input" placeholder="Song title" />
				</div>
				<div class="form-group">
					<label for="song-artist">Artist</label>
					<input id="song-artist" type="text" bind:value={artist} class="input" placeholder="Artist name" />
				</div>
			</div>
			<div class="form-group">
				<label for="song-lyrics">Lyrics</label>
				<textarea id="song-lyrics" bind:value={lyrics} class="input lyrics-input" rows="12" placeholder="Paste lyrics here..."></textarea>
			</div>
			{#if formError}
				<div class="error-msg">{formError}</div>
			{/if}
			<div class="form-actions">
				<button class="btn btn-ghost" onclick={() => { cancelEdit(); showForm = false; }}>Cancel</button>
				<button class="btn btn-accent" onclick={handleSubmit} disabled={saving}>
					{saving ? 'Saving...' : editingId ? 'Update' : 'Add'}
				</button>
			</div>
		</div>
	{/if}

	{#if loading}
		<p class="loading-text">Loading songs...</p>
	{:else if songs.length === 0}
		<div class="empty-state">
			<p>No songs yet. Click "Seed Luchini" to get started with Camp Lo.</p>
		</div>
	{:else}
		<div class="songs-grid">
			{#each songs as song}
				<div class="song-card">
					<div class="song-info">
						<h3>{song.title}</h3>
						<p class="song-artist">{song.artist}</p>
						<p class="song-preview">{song.lyrics.slice(0, 120)}...</p>
					</div>
					{#if $isAdmin}
					<div class="song-actions">
						<button class="btn btn-sm btn-ghost" onclick={() => { startEdit(song); showForm = true; }}>Edit</button>
						<button class="btn btn-sm btn-danger" onclick={() => handleDelete(song.id)}>Delete</button>
					</div>
				{/if}
				</div>
			{/each}
		</div>
	{/if}
</div>

<style>
	.portal {
		max-width: 800px;
		margin: 0 auto;
	}

	.portal-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 1.5rem;
	}

	.portal-header h1 {
		font-family: var(--font-mono);
		font-size: 1.5rem;
	}

	.portal-actions {
		display: flex;
		gap: 0.5rem;
	}

	.notice {
		background: var(--bg-card);
		border: 1px solid var(--border);
		border-radius: 0.5rem;
		padding: 0.75rem 1rem;
		color: var(--text-dim);
		font-size: 0.85rem;
		margin-bottom: 1rem;
	}

	.song-form {
		background: var(--bg-card);
		border: 1px solid var(--border);
		border-radius: 0.75rem;
		padding: 1.5rem;
		margin-bottom: 1.5rem;
	}

	.song-form h2 {
		font-size: 1.1rem;
		margin-bottom: 1rem;
	}

	.form-row {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1rem;
	}

	.form-group {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		margin-bottom: 0.75rem;
	}

	.form-group label {
		font-size: 0.8rem;
		font-weight: 600;
		color: var(--text-dim);
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}

	.lyrics-input {
		resize: vertical;
		font-family: var(--font-mono);
		font-size: 0.85rem;
		line-height: 1.6;
	}

	.form-actions {
		display: flex;
		gap: 0.5rem;
		justify-content: flex-end;
	}

	.error-msg {
		color: var(--error);
		font-size: 0.85rem;
		margin-bottom: 0.75rem;
	}

	.loading-text {
		color: var(--text-dim);
		text-align: center;
		padding: 2rem;
	}

	.empty-state {
		text-align: center;
		padding: 3rem 1rem;
		color: var(--text-dim);
	}

	.songs-grid {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.song-card {
		background: var(--bg-card);
		border: 1px solid var(--border);
		border-radius: 0.75rem;
		padding: 1rem 1.25rem;
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		gap: 1rem;
	}

	.song-info h3 {
		font-size: 1rem;
		margin-bottom: 0.15rem;
	}

	.song-artist {
		font-size: 0.8rem;
		color: var(--accent-glow);
		margin-bottom: 0.5rem;
	}

	.song-preview {
		font-size: 0.8rem;
		color: var(--text-dim);
		font-family: var(--font-mono);
		line-height: 1.4;
	}

	.song-actions {
		display: flex;
		gap: 0.35rem;
		flex-shrink: 0;
	}

	.claim-error {
		color: var(--error);
		font-size: 0.8rem;
		margin-top: 0.5rem;
	}

	@media (max-width: 640px) {
		.form-row {
			grid-template-columns: 1fr;
		}
	}
</style>
