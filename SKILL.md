---
name: explainer-html
description: Write a single-page HTML explainer with optional pannable/zoomable Mermaid diagrams. Use when the user asks for an "explainer", "schema diagram doc", "writeup with diagrams", or wants to document a system/flow/schema in a shareable HTML file.
---

# Explainer HTML

**End by running `open <path>` to view it locally. Never invoke `/serve-html` — that's a separate user-initiated command.**

Single-page HTML explainer. Slim CSS, one file, no build step. Lives in `docs/` (or wherever the user says). Diagrams are optional: when one helps, it's Mermaid via CDN and pan/zoom-able (panzoom@9).

## Principles

Write for a fast, sharp reader who holds little in their head at once. That means: the point first, small chunks, nothing to memorise, no filler. Concretely:

- **Conclusion first.** Open the doc with what the thing *is* and why it exists; open each section with its takeaway, then the detail. Order: identity → schema → flow → edge cases / gotchas. Skip what this reader can derive.
- **Each section stands on its own.** Don't make the reader carry a fact from three sections back to follow this one. Restate the single word they need instead of pointing them backward.
- **A standalone artifact, not a reply.** Typically the doc doesn't reference the conversation that produced it. Cut "as discussed", "you asked for", "the previous version", "this iteration", and any pointer to the chat — state the content directly. Pitch it to its real audience and assume the domain knowledge they have; this isn't written for a stranger.
- **Scannable over prose.** Short chunks. Tables and bullet lists beat paragraphs. One idea per bullet, with the word that carries it in **bold** so the eye lands on it. ~150 lines is a ceiling, not a target — if fewer covers it, stop there.
- **Plain, direct words.** Say the thing. Cut any sentence that only sets up the next one. No filler or hedges ("it's worth noting", "that said", "the reality is", "here's the thing"), and no dressing a claim up as candour ("let's be honest", "the hard/honest truth", "load-bearing", and the rest of that family).
- **Diagram only when it pays its way.** Reach for one only when it shows structure prose handles badly — schema relationships (`erDiagram`), branching or multi-step flow (`flowchart LR`, which usually beats TD for width), or cross-system call order (`sequenceDiagram`). A plain list, a short linear process, or anything simple wants a table or bullets, not a diagram. Never add one just to have one; a text-only explainer is fine.
- **Wide.** `body { max-width: 1100px }`. Mermaid `useMaxWidth: false` so wide diagrams aren't squished — pan/zoom handles overflow.
- **No emojis** unless the user asks. No comment-noise in the HTML.
- **Don't invent.** If a fact isn't in the code/schema/conversation, leave it out — don't fill gaps with plausible-sounding lore.

## How to assemble

The CSS and JS that power the explainer live as **separate files in this skill directory**. Read them and paste verbatim — don't reconstruct from memory, don't paraphrase, don't trim "to save space". Past failures: agent trimmed `toggleFullscreen` and the Escape handler when re-typing the JS inline. Externalising them prevents that.

Paths below use `${CLAUDE_SKILL_DIR}`, which resolves to this skill's directory wherever it's installed (personal, project, or plugin).

1. **Read** `${CLAUDE_SKILL_DIR}/explainer.css`. Paste its contents inside `<style>...</style>`.
2. **Diagrams only:** **Read** `${CLAUDE_SKILL_DIR}/explainer.js` and paste inside the inline `<script>...</script>` after the panzoom + mermaid CDN tags. With no diagrams, skip this and drop those tags too (see scaffold).
3. **Per diagram:** **Read** `${CLAUDE_SKILL_DIR}/diagram-block.html` and copy the block. Replace the placeholder mermaid source between the `data-mermaid="..."` quotes with the diagram you want.
4. Run the div-balance check (see "Multiple diagrams" below) after writing the file.

## HTML scaffold

Use this shell and splice in the sibling files. **No diagrams? Drop the two CDN `<script>` tags and the inline `explainer.js` block** — they exist only to render and pan/zoom diagrams. Keep the CSS.

```html
<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>TITLE</title>
<style>
/* ← paste contents of explainer.css here */
</style>
<script src="https://cdn.jsdelivr.net/npm/panzoom@9.4.3/dist/panzoom.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.min.js"></script>
<script>
/* ← paste contents of explainer.js here */
</script>
</head><body>

<h1>TITLE</h1>
<p class="lede">One sentence: what this is and the problem it solves.</p>

<h2>Section</h2>
<p>…</p>

<!-- ← paste diagram-block.html per diagram, replacing the mermaid source -->

</body></html>
```

## Why UMD scripts (not ES modules)

The CDN tags above load mermaid + panzoom as plain `<script src="…">` UMD bundles, not ES modules. Reason: ES module `import` over `file://` triggers a CORS error in browsers ("Unsafe attempt to load URL ... 'file:' URLs are treated as unique security origins"). UMD scripts have no such restriction, so the explainer opens directly with `open path/to/file.html` — no local server needed.

Inline scripts run during head parsing (before `<body>`), so `explainer.js` wraps everything in `DOMContentLoaded` to ensure the diagram divs exist when querySelectorAll runs.

## Viewport sizing

`explainer.js` sets each viewport's height after the diagram renders, based on the SVG's natural aspect ratio at fit scale. Square ER diagrams don't sit stranded in a long-thin frame, and wide LR flowcharts don't get squished too short. Min 240px, max 720px. Don't set a fixed `height` on `.diagram-viewport` — let the JS handle it.

The natural SVG dimensions are captured **once** right after `mermaid.render()`, before panzoom takes over the transform. Every fit/reset/fullscreen call uses those stored constants — never re-reads `getBoundingClientRect()`. Re-reading is unsafe because bbox returns the panzoom-transformed size, which compounds previous scales each time and causes Reset/Fullscreen to drift or zoom in unexpectedly.

## Mermaid gotchas in `data-mermaid="…"`

The diagram source lives inside a double-quoted HTML attribute. Two collision hazards:

- **`erDiagram` relationship labels need quotes** but you can't use raw `"`. Write them as `&quot;...&quot;` — the browser decodes the entity, so mermaid sees a real double-quoted label. Single quotes (`'...'`) are NOT valid syntax for erDiagram labels.
- **Apostrophes are fine** in flowchart text (`Snapshot each candidate's row`) because the attribute is double-quoted. Don't switch the attribute to single-quoted — that breaks both apostrophes and any inner single quotes.
- **Sequence diagram messages** also can't contain raw `"` inside the attribute. Drop the quotes from `Send "hello"` → `Send hello`, or use `&quot;`.
- `erDiagram` doesn't support `text[]` — use `text_array` (or `text` with a comment).
- `<br/>` works inside flowchart node labels for line breaks. Avoid `&lt;`/`&gt;` inside labels.

## Multiple diagrams — verify the `</div>` balance

Each diagram block from `diagram-block.html` opens and closes a balanced set of divs (wrap → toolbar/viewport → inner). When you paste two or more, the easy slip is dropping the trailing `</div>` that closes `.diagram-wrap`. It fails **silently**: the unclosed wrap swallows every following section into the diagram frame, and the page still renders, so you won't notice without looking.

Before finishing, confirm the body's div tags balance:

```bash
python3 -c "import re,sys; b=open(sys.argv[1]).read().split('<body>')[1].split('</body>')[0]; print('div balance', len(re.findall(r'<div\b',b)), len(re.findall(r'</div>',b)))" docs/your-file.html
```

The two counts must be equal. A mismatch means a diagram-wrap (or other block) lost its `</div>` — walk the diagram blocks to find it. Run this check after every write or edit to an explainer.
