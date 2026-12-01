# NEON WARD

An original 90s anime OVA style beat 'em up for the browser. Two fighters, Ren Asagiri and Kyoko Shiba, each with three stages and their own bosses.

**Play:** https://phil526.github.io/neon_ward/ (works with keyboard, a controller, and touch on iPad).

## Build

```
npm install
node build.mjs
```

`node build.mjs` writes `dist/neon-ward.html` (one self-contained page) and refreshes `index.html` at the repository root, which is the page GitHub Pages serves. Images are converted to WebP with `tools/towebp.py` (needs Python 3 with Pillow).

Art: ChatGPT. Recorded hits and voices: Higgsfield. All characters and stories are original.
