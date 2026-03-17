<script lang="ts">
	import { user, userProfile, signInWithGoogle, saveApiKey, removeApiKey } from '$lib/stores/auth';
	import { clearVocabularyCache } from '$lib/vocabulary';

	let newApiKey = $state('');
	let saving = $state(false);
	let message = $state('');

	async function handleSaveKey() {
		if (!newApiKey.trim()) return;
		saving = true;
		message = '';
		try {
			await saveApiKey(newApiKey.trim());
			newApiKey = '';
			message = 'API key saved.';
		} catch (e: unknown) {
			message = e instanceof Error ? e.message : 'Failed to save key';
		} finally {
			saving = false;
		}
	}

	async function handleRemoveKey() {
		if (!confirm('Remove your saved API key?')) return;
		saving = true;
		try {
			await removeApiKey();
			message = 'API key removed.';
		} catch (e: unknown) {
			message = e instanceof Error ? e.message : 'Failed to remove key';
		} finally {
			saving = false;
		}
	}

	async function handleClearCache() {
		await clearVocabularyCache();
		message = 'Vocabulary cache cleared.';
	}
</script>

<svelte:head>
	<title>VektorSpace - Settings</title>
</svelte:head>

<div class="settings">
	<h1>Settings</h1>

	{#if !$user}
		<div class="card">
			<h2>Sign In Required</h2>
			<p>Sign in with Google to save your API key and manage your account.</p>
			<button class="btn btn-accent" onclick={signInWithGoogle}>Sign In with Google</button>
		</div>
	{:else}
		<div class="card">
			<h2>Google AI API Key</h2>
			<p class="description">
				Get your free API key from
				<a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com</a>.
				Your key is stored in your Firestore profile.
			</p>

			{#if $userProfile?.geminiApiKey}
				<div class="key-status">
					<span class="key-badge">Key saved</span>
					<span class="key-preview">{$userProfile.geminiApiKey.slice(0, 8)}...</span>
				</div>
				<div class="key-actions">
					<button class="btn btn-danger btn-sm" onclick={handleRemoveKey} disabled={saving}>
						Remove Key
					</button>
				</div>
			{/if}

			<div class="key-form">
				<input
					type="password"
					bind:value={newApiKey}
					placeholder={$userProfile?.geminiApiKey ? 'Replace with new key...' : 'Paste your API key...'}
					class="input"
				/>
				<button class="btn btn-accent" onclick={handleSaveKey} disabled={saving || !newApiKey.trim()}>
					{saving ? 'Saving...' : $userProfile?.geminiApiKey ? 'Replace' : 'Save'}
				</button>
			</div>

			{#if message}
				<p class="message">{message}</p>
			{/if}
		</div>

		<div class="card">
			<h2>Cache</h2>
			<p class="description">
				Vocabulary embeddings are cached locally in your browser for faster remixes.
			</p>
			<button class="btn btn-ghost" onclick={handleClearCache}>Clear Vocabulary Cache</button>
		</div>

		<div class="card">
			<h2>Account</h2>
			<div class="account-info">
				{#if $user.photoURL}
					<img src={$user.photoURL} alt="" class="account-avatar" />
				{/if}
				<div>
					<p class="account-name">{$user.displayName}</p>
					<p class="account-email">{$user.email}</p>
				</div>
			</div>
		</div>
	{/if}
</div>

<style>
	.settings {
		max-width: 600px;
		margin: 0 auto;
	}

	h1 {
		font-family: var(--font-mono);
		font-size: 1.5rem;
		margin-bottom: 1.5rem;
	}

	.card {
		background: var(--bg-card);
		border: 1px solid var(--border);
		border-radius: 0.75rem;
		padding: 1.5rem;
		margin-bottom: 1rem;
	}

	.card h2 {
		font-size: 1rem;
		margin-bottom: 0.5rem;
	}

	.description {
		font-size: 0.85rem;
		color: var(--text-dim);
		margin-bottom: 1rem;
		line-height: 1.5;
	}

	.key-status {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		margin-bottom: 0.75rem;
	}

	.key-badge {
		font-size: 0.8rem;
		color: var(--success);
		font-weight: 500;
	}

	.key-preview {
		font-family: var(--font-mono);
		font-size: 0.8rem;
		color: var(--text-dim);
	}

	.key-actions {
		margin-bottom: 0.75rem;
	}

	.key-form {
		display: flex;
		gap: 0.5rem;
	}

	.key-form input {
		flex: 1;
	}

	.message {
		font-size: 0.85rem;
		color: var(--success);
		margin-top: 0.75rem;
	}

	.account-info {
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}

	.account-avatar {
		width: 48px;
		height: 48px;
		border-radius: 50%;
	}

	.account-name {
		font-weight: 500;
	}

	.account-email {
		font-size: 0.85rem;
		color: var(--text-dim);
	}
</style>
