<script lang="ts">
    import TranspositionVisual from "$lib/TranspositionVisual.svelte";
</script>

<svelte:head>
    <title>VektorSpace - About</title>
    <meta
        name="description"
        content="Learn how VektorSpace uses word embeddings and vector displacement to remix song lyrics into new semantic dimensions."
    />
</svelte:head>

<div class="about">
    <div class="hero">
        <h1>What is <span class="accent">V</span>ektorSpace?</h1>
        <p class="tagline">
            A lyric remix engine that uses the geometry of language to transpose
            songs into new semantic dimensions.
        </p>
    </div>

    <section class="section">
        <h2>The Idea</h2>
        <p>
            Every word lives as a point in a high-dimensional vector space — a
            coordinate system learned by AI models from billions of sentences.
            Words with similar meanings cluster together: <em>"love"</em> sits
            near <em>"heart"</em> and <em>"passion"</em>, while
            <em>"ocean"</em> neighbors <em>"wave"</em> and <em>"tide"</em>.
        </p>
        <p>
            VektorSpace exploits this geometry. Given any song, it computes a
            single
            <strong>displacement vector</strong> — the directional shift between
            an anchor word and a seed word you choose — and applies that same shift
            to every word in the lyrics. The result is a complete re-imagination
            of the song, pushed into a new corner of meaning-space.
        </p>
    </section>

    <section class="section">
        <h2>The Inspiration</h2>
        <p>
            This project was inspired by <strong>"Luchini"</strong> by Camp Lo —
            a 1997 hip-hop track so lyrically dense that its own producer, Ski
            Beatz, admitted he only understood about
            <em>20% of their conversations</em>. There was even talk of shipping
            a dictionary with the album.
        </p>
        <p>
            Lines like <em>"Harlem River Quiver"</em> (a reference to a 1928
            Duke Ellington track) and <em>"Belafonte Vigga"</em> (a nod to Harry
            Belafonte's swagger) weren't just rap bars — they were an invented language
            woven from Blaxploitation films, jazz, and Bronx street poetry.
        </p>
        <p>
            That absurdity sparked a question: <strong
                >what happens if you stop trying to
                <em>understand</em> words and start treating them as pure geometry?</strong
            >
            VektorSpace is the answer — a tool that doesn't interpret lyrics, just
            displaces them through vector space and sees what's on the other side.
        </p>
        <div class="remix-example">
            <img
                src="/luchini_with_love.png"
                alt="Luchini remixed with seed word 'love' — original vs transposed lyrics side by side"
                class="remix-screenshot"
            />
            <p class="caption">
                Luchini remixed with the seed word <strong>"love"</strong> — every
                content word displaced through vector space.
            </p>
        </div>
    </section>

    <section class="section">
        <h2>How It Works</h2>
        <div class="steps">
            <div class="step">
                <div class="step-number">1</div>
                <div class="step-content">
                    <h3>Embed</h3>
                    <p>
                        Every word in the song (plus a 20,000-word vocabulary)
                        is converted into a high-dimensional vector using
                        Google's Gemini embedding model. These vectors capture
                        the <em>meaning</em> of each word as a position in space.
                    </p>
                </div>
            </div>
            <div class="step">
                <div class="step-number">2</div>
                <div class="step-content">
                    <h3>Displace</h3>
                    <p>
                        The engine computes <code
                            >V_delta = embed(seed) − embed(anchor)</code
                        >
                        — the vector pointing from the song's anchor word to your
                        chosen seed word. This displacement encodes the
                        <em>direction</em> of the semantic shift.
                    </p>
                </div>
            </div>
            <div class="step">
                <div class="step-number">3</div>
                <div class="step-content">
                    <h3>Transpose</h3>
                    <p>
                        Every content word is shifted: <code
                            >V_new = V_word + V_delta</code
                        >. The engine then finds the nearest word in the
                        vocabulary to each shifted point — the
                        <em>nearest-neighbor</em> lookup. That's the transposed word.
                    </p>
                </div>
            </div>
        </div>
    </section>

    <section class="section">
        <h2>See It In Action</h2>
        <p class="visual-intro">
            Watch the displacement vector push every word to a new location in
            the space. When they arrive, they snap to their nearest neighbor — a
            completely new word.
        </p>
        <TranspositionVisual />
    </section>

    <section class="section">
        <h2>What Makes It Different</h2>
        <p>
            This isn't AI-generated text. There's no language model writing new
            lyrics. Instead, VektorSpace performs a <strong
                >purely geometric operation</strong
            > on the embedding space — every word is mechanically displaced, and
            the result is whatever word happens to live at the destination coordinates.
            The output is surprising, sometimes poetic, sometimes absurd — but always
            a faithful reflection of the underlying geometry of meaning.
        </p>
    </section>

    <section class="section tech-section">
        <h2>Built With</h2>
        <div class="tech-grid">
            <div class="tech-item">
                <span class="tech-name">Svelte 5</span>
                <span class="tech-desc">Reactive frontend framework</span>
            </div>
            <div class="tech-item">
                <span class="tech-name">Gemini Embeddings</span>
                <span class="tech-desc">Google AI word vectors</span>
            </div>
            <div class="tech-item">
                <span class="tech-name">Firebase</span>
                <span class="tech-desc">Auth, Firestore, hosting</span>
            </div>
            <div class="tech-item">
                <span class="tech-name">SvelteKit</span>
                <span class="tech-desc">Full-stack routing & SSR</span>
            </div>
        </div>
    </section>

    <div class="cta">
        <a href="/" class="btn btn-accent btn-lg">Try the Remix Engine →</a>
        <p class="repo-link">
            <a
                href="https://github.com/antman786/VektorSpace"
                target="_blank"
                rel="noopener">View source on GitHub →</a
            >
        </p>
    </div>
</div>

<style>
    .about {
        max-width: 760px;
        margin: 0 auto;
    }

    .hero {
        text-align: center;
        margin-bottom: 3rem;
        padding: 1rem 0;
    }

    .hero h1 {
        font-family: var(--font-mono);
        font-size: 2rem;
        margin-bottom: 0.75rem;
        letter-spacing: -0.02em;
    }

    .accent {
        color: var(--accent-glow);
    }

    .tagline {
        color: var(--text-dim);
        font-size: 1.05rem;
        line-height: 1.6;
        max-width: 540px;
        margin: 0 auto;
    }

    .section {
        margin-bottom: 2.5rem;
    }

    .section h2 {
        font-family: var(--font-mono);
        font-size: 1.2rem;
        margin-bottom: 0.75rem;
        color: var(--accent-glow);
    }

    .section p {
        color: var(--text);
        font-size: 0.92rem;
        line-height: 1.7;
        margin-bottom: 0.75rem;
    }

    code {
        font-family: var(--font-mono);
        font-size: 0.85em;
        background: var(--bg-input);
        padding: 0.15em 0.4em;
        border-radius: 0.25rem;
        color: var(--accent-glow);
    }

    /* Steps */
    .steps {
        display: flex;
        flex-direction: column;
        gap: 1.25rem;
    }

    .step {
        display: flex;
        gap: 1rem;
        background: var(--bg-card);
        border: 1px solid var(--border);
        border-radius: 0.75rem;
        padding: 1.25rem;
    }

    .step-number {
        flex-shrink: 0;
        width: 36px;
        height: 36px;
        display: flex;
        align-items: center;
        justify-content: center;
        background: var(--accent-dim);
        color: var(--accent-glow);
        border-radius: 50%;
        font-family: var(--font-mono);
        font-weight: 700;
        font-size: 0.9rem;
    }

    .step-content h3 {
        font-size: 1rem;
        margin-bottom: 0.35rem;
        font-family: var(--font-mono);
    }

    .step-content p {
        margin-bottom: 0;
        font-size: 0.88rem;
    }

    /* Visual section */
    .visual-intro {
        margin-bottom: 1rem;
    }

    /* Tech grid */
    .tech-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 0.75rem;
    }

    .tech-item {
        background: var(--bg-card);
        border: 1px solid var(--border);
        border-radius: 0.5rem;
        padding: 0.75rem 1rem;
        display: flex;
        flex-direction: column;
        gap: 0.2rem;
    }

    .tech-name {
        font-family: var(--font-mono);
        font-weight: 600;
        font-size: 0.9rem;
    }

    .tech-desc {
        font-size: 0.8rem;
        color: var(--text-dim);
    }

    /* Remix example */
    .remix-example {
        margin-top: 1.25rem;
    }

    .remix-screenshot {
        width: 100%;
        border-radius: 0.75rem;
        border: 1px solid var(--border);
    }

    .caption {
        font-size: 0.8rem;
        color: var(--text-dim);
        text-align: center;
        margin-top: 0.5rem;
    }

    /* CTA */
    .cta {
        text-align: center;
        padding: 2rem 0 1rem;
    }

    .repo-link {
        margin-top: 1rem;
    }

    .repo-link a {
        font-size: 0.85rem;
        color: var(--text-dim);
        font-family: var(--font-mono);
    }

    .repo-link a:hover {
        color: var(--accent-glow);
    }

    :global(.btn-lg) {
        padding: 0.75rem 2rem;
        font-size: 1rem;
        font-weight: 600;
        font-family: var(--font-mono);
    }

    @media (max-width: 640px) {
        .hero h1 {
            font-size: 1.5rem;
        }

        .tagline {
            font-size: 0.95rem;
        }

        .tech-grid {
            grid-template-columns: 1fr;
        }

        .step {
            flex-direction: column;
            gap: 0.75rem;
        }
    }
</style>
