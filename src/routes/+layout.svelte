<script lang="ts">
	import "../app.css";
	import { onMount } from "svelte";
	import {
		initAuth,
		user,
		authLoading,
		signInWithGoogle,
		signOut,
	} from "$lib/stores/auth";
	import { page } from "$app/stores";

	let { children } = $props();
	let mobileMenuOpen = $state(false);

	onMount(() => {
		initAuth();
	});

	function closeMenu() {
		mobileMenuOpen = false;
	}
</script>

<div class="app">
	<header>
		<nav>
			<a href="/" class="logo" onclick={closeMenu}>
				<span class="logo-v">V</span>ektorSpace
			</a>
			<button
				class="hamburger"
				class:open={mobileMenuOpen}
				onclick={() => (mobileMenuOpen = !mobileMenuOpen)}
				aria-label="Toggle menu"
			>
				<span></span><span></span><span></span>
			</button>
			<div class="nav-body" class:open={mobileMenuOpen}>
				<div class="nav-links">
					<a
						href="/"
						class:active={$page.url.pathname === "/"}
						onclick={closeMenu}>Remix</a
					>
					<a
						href="/about"
						class:active={$page.url.pathname === "/about"}
						onclick={closeMenu}>About</a
					>
					<a
						href="/portal"
						class:active={$page.url.pathname === "/portal"}
						onclick={closeMenu}>Portal</a
					>
					<a
						href="/settings"
						class:active={$page.url.pathname === "/settings"}
						onclick={closeMenu}>Settings</a
					>
				</div>
				<div class="auth-section">
					{#if $authLoading}
						<span class="auth-loading">...</span>
					{:else if $user}
						<div class="user-info">
							{#if $user.photoURL}
								<img
									src={$user.photoURL}
									alt=""
									class="avatar"
								/>
							{/if}
							<span class="user-name"
								>{$user.displayName || $user.email}</span
							>
							<button
								onclick={() => {
									signOut();
									closeMenu();
								}}
								class="btn btn-sm btn-ghost">Sign Out</button
							>
						</div>
					{:else}
						<button
							onclick={() => {
								signInWithGoogle();
								closeMenu();
							}}
							class="btn btn-sm btn-accent">Sign In</button
						>
					{/if}
				</div>
			</div>
		</nav>
	</header>

	<main>
		{@render children()}
	</main>
</div>

<style>
	.app {
		min-height: 100vh;
		display: flex;
		flex-direction: column;
	}

	header {
		border-bottom: 1px solid var(--border);
		background: var(--bg-card);
		position: sticky;
		top: 0;
		z-index: 100;
	}

	nav {
		max-width: 1200px;
		margin: 0 auto;
		padding: 0.75rem 1.5rem;
		display: flex;
		align-items: center;
		gap: 2rem;
		flex-wrap: wrap;
	}

	.logo {
		font-family: var(--font-mono);
		font-size: 1.25rem;
		font-weight: 700;
		color: var(--text);
		text-decoration: none;
	}

	.logo-v {
		color: var(--accent-glow);
	}

	.hamburger {
		display: none;
		background: none;
		border: none;
		cursor: pointer;
		padding: 0.25rem;
		margin-left: auto;
		flex-direction: column;
		gap: 4px;
	}

	.hamburger span {
		display: block;
		width: 22px;
		height: 2px;
		background: var(--text);
		border-radius: 2px;
		transition:
			transform 0.25s,
			opacity 0.25s;
	}

	.hamburger.open span:nth-child(1) {
		transform: translateY(6px) rotate(45deg);
	}
	.hamburger.open span:nth-child(2) {
		opacity: 0;
	}
	.hamburger.open span:nth-child(3) {
		transform: translateY(-6px) rotate(-45deg);
	}

	.nav-body {
		display: flex;
		align-items: center;
		gap: 2rem;
		flex: 1;
	}

	.nav-links {
		display: flex;
		gap: 1.5rem;
	}

	.nav-links a {
		color: var(--text-dim);
		font-size: 0.875rem;
		font-weight: 500;
		transition: color 0.2s;
	}

	.nav-links a:hover,
	.nav-links a.active {
		color: var(--text);
		text-decoration: none;
	}

	.auth-section {
		margin-left: auto;
	}

	.user-info {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.avatar {
		width: 28px;
		height: 28px;
		border-radius: 50%;
	}

	.user-name {
		font-size: 0.8rem;
		color: var(--text-dim);
	}

	.auth-loading {
		color: var(--text-dim);
	}

	main {
		flex: 1;
		max-width: 1200px;
		margin: 0 auto;
		padding: 2rem 1.5rem;
		width: 100%;
	}

	:global(.btn) {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		padding: 0.5rem 1rem;
		border-radius: 0.5rem;
		font-size: 0.875rem;
		font-weight: 500;
		border: 1px solid var(--border);
		background: var(--bg-input);
		color: var(--text);
		transition: all 0.2s;
	}

	:global(.btn:hover) {
		border-color: var(--accent);
	}

	:global(.btn-sm) {
		padding: 0.25rem 0.75rem;
		font-size: 0.8rem;
	}

	:global(.btn-accent) {
		background: var(--accent);
		border-color: var(--accent);
		color: white;
	}

	:global(.btn-accent:hover) {
		background: var(--accent-glow);
		border-color: var(--accent-glow);
	}

	:global(.btn-ghost) {
		background: transparent;
		border-color: transparent;
		color: var(--text-dim);
	}

	:global(.btn-ghost:hover) {
		color: var(--text);
		border-color: var(--border);
	}

	:global(.btn-danger) {
		background: transparent;
		border-color: var(--error);
		color: var(--error);
	}

	:global(.btn-danger:hover) {
		background: var(--error);
		color: white;
	}

	:global(.btn:disabled) {
		opacity: 0.5;
		cursor: not-allowed;
	}

	@media (max-width: 640px) {
		nav {
			padding: 0.75rem 1rem;
		}

		.hamburger {
			display: flex;
		}

		.nav-body {
			display: none;
			width: 100%;
			flex-direction: column;
			align-items: stretch;
			gap: 0.75rem;
			padding-top: 0.75rem;
		}

		.nav-body.open {
			display: flex;
		}

		.nav-links {
			flex-direction: column;
			gap: 0.5rem;
		}

		.nav-links a {
			padding: 0.5rem 0;
			font-size: 1rem;
		}

		.auth-section {
			margin-left: 0;
			padding-top: 0.5rem;
			border-top: 1px solid var(--border);
		}

		main {
			padding: 1.25rem 1rem;
		}
	}
</style>
