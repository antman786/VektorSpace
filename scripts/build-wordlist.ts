/**
 * Build a ~50k curated word list from frequency + dictionary sources.
 *
 * Usage: npx tsx scripts/build-wordlist.ts
 * Output: scripts/wordlist.txt
 */

import { readFileSync, writeFileSync, existsSync } from 'fs';
import { resolve } from 'path';

const FREQ_PATH = resolve(import.meta.dirname, 'raw-20k.txt');
const FULL_PATH = resolve(import.meta.dirname, 'raw-full.txt');
const OUT_PATH = resolve(import.meta.dirname, 'wordlist.txt');

const stops = new Set(['a', 'an', 'am', 'as', 'at', 'be', 'by', 'do', 'go',
	'he', 'if', 'in', 'is', 'it', 'me', 'my', 'no', 'of', 'on', 'or', 'so',
	'to', 'up', 'us', 'we', 'i']);

function isGoodWord(w: string): boolean {
	if (w.length < 3 || w.length > 14) return false;
	if (!/^[a-z]+$/.test(w)) return false;
	if (stops.has(w)) return false;
	return true;
}

// Supplement: culture, music, hip-hop, luxury, slang, abstract
const SUPPLEMENT = `
luchini uptown downtown midtown crosstown borough
bronx harlem brooklyn queens manhattan jersey
apollo broadway hollywood vegas miami atlanta detroit
cadillac lincoln bentley mercedes porsche ferrari lamborghini
gucci prada versace armani chanel hermes cartier rolex
paisley suede velvet satin cashmere mink marble
chandelier penthouse rooftop skyline neon chrome
champagne cognac hennessy bourbon brandy whiskey tequila
hustler grinder baller swagger drip flex swag
cipher freestyle microphone turntable vinyl
funk jazz blues gospel reggae salsa cumbia bossa
serenade ballad anthem hymn mantra requiem
pharaoh samurai gladiator centurion spartan viking
obsidian onyx ivory crimson scarlet indigo azure
turquoise emerald sapphire amethyst topaz garnet opal
tsunami avalanche earthquake blizzard monsoon
constellation supernova nebula cosmos aurora pulsar
hologram android cyborg satellite quantum
labyrinth catacombs dungeon fortress citadel bastion
elixir ambrosia nectar potion tonic serum
silhouette mirage phantom specter wraith apparition
crescendo staccato vibrato tremolo fortissimo
mosaic tapestry fresco mural collage montage
origami calligraphy hieroglyph graffiti
serpentine kaleidoscope prism fractal
velour chiffon organza taffeta brocade damask
espresso cappuccino macchiato latte mocha
truffle caviar saffron cardamom turmeric cinnamon
zephyr tempest squall gale breeze whirlwind
nocturnal ethereal celestial terrestrial astral
luminous iridescent phosphorescent incandescent
melancholy euphoria serenity tranquility bliss
vendetta nemesis protagonist antagonist
resurrection metamorphosis transcendence epiphany
sovereign dynasty monarchy aristocracy oligarchy
battalion regiment squadron platoon brigade
mercenary vigilante renegade maverick outcast pariah
archipelago peninsula isthmus fjord lagoon
monolith obelisk colossus titan leviathan behemoth
catalyst enigma paradox conundrum riddle
rhapsody symphony opus sonata concerto overture
boulevard promenade esplanade corridor vestibule
`.trim().split(/\s+/);

// Load frequency words (high priority — these are common)
const freqWords = readFileSync(FREQ_PATH, 'utf-8')
	.split('\n').map(w => w.trim().toLowerCase()).filter(isGoodWord);

// Load full dictionary
const fullWords = existsSync(FULL_PATH)
	? readFileSync(FULL_PATH, 'utf-8')
		.split('\n').map(w => w.trim().toLowerCase()).filter(isGoodWord)
	: [];

console.log(`Frequency words: ${freqWords.length}`);
console.log(`Full dict words: ${fullWords.length}`);

const all = new Set<string>();

// Add all frequency words first (these are the most useful)
for (const w of freqWords) all.add(w);

// Add supplement
for (const w of SUPPLEMENT) {
	if (w.length >= 3 && /^[a-z]+$/.test(w)) all.add(w);
}

// Add from full dictionary until we hit ~50k, preferring shorter words
// (shorter = more common/useful, longer = obscure)
const fullByLength = [...new Set(fullWords)].sort((a, b) => a.length - b.length);
for (const w of fullByLength) {
	if (all.size >= 50000) break;
	all.add(w);
}

const sorted = [...all].sort();
writeFileSync(OUT_PATH, sorted.join('\n') + '\n');
console.log(`Written ${sorted.length} words to ${OUT_PATH}`);
