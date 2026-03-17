<script lang="ts">
    import { onMount } from "svelte";

    // Word positions in our 2D "vector space" — hand-placed for visual clarity
    const words = [
        { id: "love", x: 320, y: 120, newWord: "ocean" },
        { id: "heart", x: 380, y: 160, newWord: "wave" },
        { id: "fire", x: 180, y: 200, newWord: "storm" },
        { id: "dream", x: 480, y: 260, newWord: "voyage" },
        { id: "night", x: 140, y: 320, newWord: "depth" },
        { id: "soul", x: 420, y: 100, newWord: "tide" },
        { id: "rain", x: 260, y: 350, newWord: "mist" },
    ];

    // The anchor and seed — defines the displacement
    const anchor = { x: 300, y: 180, label: "anchor" };
    const seed = { x: 500, y: 300, label: "seed" };
    const dx = seed.x - anchor.x; // 200
    const dy = seed.y - anchor.y; // 120

    let phase = $state<"idle" | "displacing" | "snapped">("idle");
    let progress = $state(0); // 0 to 1
    let animFrame = 0;
    let mounted = $state(false);

    onMount(() => {
        mounted = true;
        startLoop();
        return () => cancelAnimationFrame(animFrame);
    });

    function startLoop() {
        phase = "idle";
        progress = 0;
        setTimeout(() => {
            phase = "displacing";
            const start = performance.now();
            const duration = 2000;
            function tick(now: number) {
                const elapsed = now - start;
                progress = Math.min(elapsed / duration, 1);
                if (progress < 1) {
                    animFrame = requestAnimationFrame(tick);
                } else {
                    phase = "snapped";
                    setTimeout(() => {
                        // Reset and loop
                        startLoop();
                    }, 3000);
                }
            }
            animFrame = requestAnimationFrame(tick);
        }, 1500);
    }

    function easeInOut(t: number): number {
        return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    }

    function wordX(w: (typeof words)[0]): number {
        if (phase === "idle") return w.x;
        const e = easeInOut(progress);
        return w.x + dx * e;
    }

    function wordY(w: (typeof words)[0]): number {
        if (phase === "idle") return w.y;
        const e = easeInOut(progress);
        return w.y + dy * e;
    }

    function trailOpacity(): number {
        if (phase === "idle") return 0;
        if (phase === "displacing") return 0.4;
        return Math.max(0, 0.4 - (1 - progress) * 0.4);
    }
</script>

<div class="visual-container">
    <svg
        viewBox="0 0 700 480"
        xmlns="http://www.w3.org/2000/svg"
        class="transposition-svg"
    >
        <!-- Background grid -->
        {#each Array(15) as _, i}
            <line
                x1={i * 50}
                y1="0"
                x2={i * 50}
                y2="480"
                stroke="var(--border)"
                stroke-width="0.5"
                opacity="0.3"
            />
        {/each}
        {#each Array(10) as _, i}
            <line
                x1="0"
                y1={i * 50}
                x2="700"
                y2={i * 50}
                stroke="var(--border)"
                stroke-width="0.5"
                opacity="0.3"
            />
        {/each}

        <!-- Axis labels -->
        <text
            x="680"
            y="470"
            fill="var(--text-dim)"
            font-size="11"
            font-family="var(--font-mono)"
            opacity="0.5">dim₁</text
        >
        <text
            x="10"
            y="20"
            fill="var(--text-dim)"
            font-size="11"
            font-family="var(--font-mono)"
            opacity="0.5">dim₂</text
        >

        <!-- Displacement arrow (anchor → seed) -->
        <defs>
            <marker
                id="arrowhead"
                markerWidth="8"
                markerHeight="6"
                refX="8"
                refY="3"
                orient="auto"
            >
                <polygon points="0 0, 8 3, 0 6" fill="var(--accent-glow)" />
            </marker>
            <marker
                id="arrowhead-dim"
                markerWidth="8"
                markerHeight="6"
                refX="8"
                refY="3"
                orient="auto"
            >
                <polygon
                    points="0 0, 8 3, 0 6"
                    fill="var(--accent)"
                    opacity="0.4"
                />
            </marker>
        </defs>

        <!-- Main displacement vector -->
        <line
            x1={anchor.x}
            y1={anchor.y}
            x2={seed.x}
            y2={seed.y}
            stroke="var(--accent-glow)"
            stroke-width="2.5"
            stroke-dasharray={phase === "idle" ? "6 4" : "none"}
            marker-end="url(#arrowhead)"
            class="displacement-arrow"
        />
        <text
            x={(anchor.x + seed.x) / 2 + 12}
            y={(anchor.y + seed.y) / 2 - 12}
            fill="var(--accent-glow)"
            font-size="12"
            font-family="var(--font-mono)"
            font-weight="700">V_delta</text
        >

        <!-- Anchor point -->
        <circle
            cx={anchor.x}
            cy={anchor.y}
            r="6"
            fill="var(--accent)"
            class="pulse-dot"
        />
        <text
            x={anchor.x}
            y={anchor.y - 14}
            fill="var(--accent)"
            font-size="12"
            font-family="var(--font-mono)"
            font-weight="700"
            text-anchor="middle">anchor</text
        >

        <!-- Seed point -->
        <circle
            cx={seed.x}
            cy={seed.y}
            r="6"
            fill="var(--success)"
            class="pulse-dot"
        />
        <text
            x={seed.x}
            y={seed.y - 14}
            fill="var(--success)"
            font-size="12"
            font-family="var(--font-mono)"
            font-weight="700"
            text-anchor="middle">seed</text
        >

        <!-- Word dots + trails + labels -->
        {#each words as w}
            <!-- Trail line from original to displaced position -->
            {#if phase !== "idle"}
                <line
                    x1={w.x}
                    y1={w.y}
                    x2={wordX(w)}
                    y2={wordY(w)}
                    stroke="var(--accent)"
                    stroke-width="1"
                    stroke-dasharray="3 3"
                    opacity={trailOpacity()}
                />
                <!-- Per-word displacement arrow (dimmed) -->
                {#if progress > 0.1}
                    <line
                        x1={w.x}
                        y1={w.y}
                        x2={wordX(w)}
                        y2={wordY(w)}
                        stroke="var(--accent)"
                        stroke-width="1"
                        opacity="0.25"
                        marker-end="url(#arrowhead-dim)"
                    />
                {/if}
            {/if}

            <!-- Ghost of original position -->
            {#if phase !== "idle" && progress > 0.05}
                <circle
                    cx={w.x}
                    cy={w.y}
                    r="4"
                    fill="none"
                    stroke="var(--text-dim)"
                    stroke-width="1"
                    opacity={0.3 * (1 - progress * 0.5)}
                />
                <text
                    x={w.x}
                    y={w.y + 18}
                    fill="var(--text-dim)"
                    font-size="10"
                    font-family="var(--font-mono)"
                    text-anchor="middle"
                    opacity={0.4 * (1 - progress * 0.3)}>{w.id}</text
                >
            {/if}

            <!-- Moving word dot -->
            <circle
                cx={wordX(w)}
                cy={wordY(w)}
                r="5"
                fill={phase === "snapped" ? "var(--success)" : "var(--text)"}
                class:word-dot={true}
                class:snapped={phase === "snapped"}
            >
                {#if phase === "snapped"}
                    <animate
                        attributeName="r"
                        from="5"
                        to="9"
                        dur="0.3s"
                        fill="freeze"
                    />
                    <animate
                        attributeName="r"
                        from="9"
                        to="5"
                        dur="0.3s"
                        begin="0.3s"
                        fill="freeze"
                    />
                {/if}
            </circle>

            <!-- Word label (transitions from original to new word) -->
            <text
                x={wordX(w)}
                y={wordY(w) - 12}
                fill={phase === "snapped" ? "var(--success)" : "var(--text)"}
                font-size="11"
                font-family="var(--font-mono)"
                font-weight="600"
                text-anchor="middle"
                >{phase === "snapped" ? w.newWord : w.id}</text
            >
        {/each}

        <!-- Legend -->
        <g transform="translate(20, 420)">
            <rect
                x="0"
                y="0"
                width="200"
                height="50"
                rx="6"
                fill="var(--bg-card)"
                stroke="var(--border)"
                stroke-width="1"
                opacity="0.9"
            />
            <circle cx="16" cy="16" r="4" fill="var(--accent)" />
            <text
                x="28"
                y="20"
                fill="var(--text-dim)"
                font-size="10"
                font-family="var(--font-mono)">Anchor word</text
            >
            <circle cx="16" cy="36" r="4" fill="var(--success)" />
            <text
                x="28"
                y="40"
                fill="var(--text-dim)"
                font-size="10"
                font-family="var(--font-mono)">Seed / transposed</text
            >
        </g>

        <!-- Phase indicator -->
        <text
            x="350"
            y="465"
            fill="var(--accent-glow)"
            font-size="12"
            font-family="var(--font-mono)"
            text-anchor="middle"
            font-weight="700"
            opacity="0.8"
        >
            {#if phase === "idle"}
                V_delta = embed(seed) − embed(anchor)
            {:else if phase === "displacing"}
                Displacing: V_new = V_word + V_delta
            {:else}
                Nearest neighbor → new word!
            {/if}
        </text>
    </svg>
</div>

<style>
    .visual-container {
        width: 100%;
        max-width: 700px;
        margin: 0 auto;
    }

    .transposition-svg {
        width: 100%;
        height: auto;
        border: 1px solid var(--border);
        border-radius: 0.75rem;
        background: var(--bg);
    }

    .pulse-dot {
        animation: pulse 2s ease-in-out infinite;
    }

    .word-dot {
        transition: fill 0.3s ease;
    }

    .word-dot.snapped {
        filter: drop-shadow(0 0 6px var(--success));
    }

    .displacement-arrow {
        filter: drop-shadow(0 0 4px var(--accent-glow));
    }

    @keyframes pulse {
        0%,
        100% {
            opacity: 1;
        }
        50% {
            opacity: 0.6;
        }
    }
</style>
