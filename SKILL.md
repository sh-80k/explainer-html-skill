---
name: explainer-html
description: Write a single-page HTML explainer with pannable/zoomable Mermaid diagrams. Use when the user asks for an "explainer", "schema diagram doc", "writeup with diagrams", or wants to document a system/flow/schema in a shareable HTML file.
---

# Explainer HTML

Single-page HTML explainer. Slim CSS, Mermaid via CDN, diagrams are pan/zoom-able (panzoom@9). One file, no build step. Lives in `docs/` (or wherever the user says).

## Principles

- **Concise at the right level.** Lead with what the thing *is* and why it exists. Then schema. Then flow. Then edge cases / gotchas. Skip what a curious reader can derive.
- **Short.** Aim for ~150 lines total. Don't write paragraphs when a table or bullet list works.
- **Pick the right Mermaid type.** `erDiagram` for schema, `flowchart LR` for processes (LR usually beats TD for width), `sequenceDiagram` for cross-system call flows.
- **Wide.** `body { max-width: 1100px }`. Mermaid `useMaxWidth: false` so wide diagrams aren't squished — pan/zoom handles overflow.
- **No emojis** unless the user asks. No comment-noise in the HTML.
- **Don't invent.** If a fact isn't in the code/schema/conversation, leave it out — don't fill gaps with plausible-sounding lore.

## Scaffolding

Copy and adapt this skeleton. Each diagram is a `data-mermaid="…"` attribute on `.diagram-inner` (so the source survives in the DOM and renders programmatically).

```html
<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>TITLE</title>
<style>
  body { font: 15px/1.5 -apple-system, system-ui, sans-serif; max-width: 1100px; margin: 2rem auto; padding: 0 1.25rem; color: #222; }
  h1 { font-size: 1.6rem; margin-bottom: .25rem; }
  h2 { font-size: 1.15rem; margin-top: 2rem; padding-bottom: .25rem; border-bottom: 1px solid #ddd; }
  code, pre { font-family: ui-monospace, "SF Mono", Menlo, monospace; }
  pre { background: #f6f8fa; padding: .8rem 1rem; border-radius: 6px; overflow-x: auto; font-size: 13px; }
  code { background: #f1f3f5; padding: 1px 5px; border-radius: 3px; font-size: 13px; }
  pre code { background: none; padding: 0; }
  .lede { color: #555; margin-top: 0; }
  .small { color: #777; font-size: .85rem; }
  .callout { background: #fff8e1; border-left: 3px solid #f0b400; padding: .55rem .85rem; border-radius: 4px; margin: 1rem 0; font-size: .92rem; }
  table { border-collapse: collapse; width: 100%; font-size: 13px; margin: .5rem 0 1rem; }
  th, td { border-bottom: 1px solid #e6e6e6; padding: .35rem .55rem; text-align: left; vertical-align: top; }
  th { background: #fafafa; font-weight: 600; }

  .diagram-wrap { border: 1px solid #e6e6e6; border-radius: 6px; margin: 1rem 0; }
  .diagram-toolbar { display: flex; align-items: center; gap: 8px; padding: 6px 10px; background: #fafafa; border-bottom: 1px solid #eee; font-size: 12px; color: #777; user-select: none; }
  .diagram-toolbar .spacer { flex: 1; }
  .diagram-toolbar button { background: #fff; border: 1px solid #ddd; color: #555; padding: 2px 9px; border-radius: 4px; cursor: pointer; font-size: 12px; }
  .diagram-viewport { position: relative; width: 100%; min-height: 240px; overflow: hidden; background: #fff; /* JS sets height after render to match diagram aspect */ }
  .diagram-viewport.pz-active::before { content: ''; position: absolute; inset: 0; border: 2px solid #4a8fe7; border-radius: inherit; pointer-events: none; z-index: 2; }
  .diagram-viewport:not(.pz-active)::after { content: 'Click to enable zoom'; position: absolute; bottom: 8px; right: 12px; font-size: 11px; color: #888; background: #f6f6f6; padding: 2px 8px; border-radius: 4px; pointer-events: none; opacity: .8; }
  .diagram-inner { transform-origin: 0 0; cursor: grab; display: inline-block; padding: 20px; }
  .diagram-inner:active { cursor: grabbing; }
  .diagram-inner svg { max-width: none !important; height: auto !important; }

  .diagram-wrap.fullscreen { position: fixed; inset: 0; z-index: 9999; margin: 0; border-radius: 0; border: none; display: flex; flex-direction: column; background: #fff; }
  .diagram-wrap.fullscreen .diagram-toolbar { flex-shrink: 0; }
  .diagram-wrap.fullscreen .diagram-viewport { flex: 1 1 0; height: auto; }
</style>
<script src="https://cdn.jsdelivr.net/npm/panzoom@9.4.3/dist/panzoom.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.min.js"></script>
<script>
window.addEventListener("DOMContentLoaded", async () => {
  mermaid.initialize({ startOnLoad: false, theme: "neutral", flowchart: { useMaxWidth: false, htmlLabels: true } });
  const instances = new Map();
  // sw/sh are the SVG's NATURAL dimensions captured once after render. Don't
  // re-measure via getBoundingClientRect after panzoom is initialized — bbox
  // returns the transformed size, which compounds previous scales on each fit.
  function autoSizeViewport(viewport, sw, sh) {
    const vw = viewport.clientWidth, pad = 40;
    const fitScale = Math.min(vw / (sw + pad), 1.0); // no upscaling beyond natural
    viewport.style.height = Math.min(720, Math.max(240, sh * fitScale + pad)) + "px";
  }
  function fit(viewport, instance, sw, sh, maxScale = 1.0) {
    const vw = viewport.clientWidth, vh = viewport.clientHeight;
    const scale = Math.min(vw / (sw + 40), vh / (sh + 40), maxScale) * 0.95;
    const x = (vw - sw * scale) / 2, y = Math.max(0, (vh - sh * scale) / 2);
    instance.zoomAbs(0,0,scale); instance.moveTo(x, y);
    const d = instances.get(viewport); if (d) { d.fitX = x; d.fitY = y; d.fitScale = scale; }
  }
  for (const container of document.querySelectorAll(".diagram-inner[data-mermaid]")) {
    const id = "m" + Math.random().toString(36).slice(2,8);
    try { const { svg } = await mermaid.render(id, container.dataset.mermaid); container.innerHTML = svg; }
    catch (e) { container.innerHTML = `<pre style="color:#a00">Diagram error: ${e.message}</pre>`; continue; }
    const viewport = container.closest(".diagram-viewport");
    // Capture natural SVG dims BEFORE panzoom takes over the transform.
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    const svgEl = container.querySelector("svg");
    const nat = svgEl.getBoundingClientRect();
    const sw = nat.width || 800, sh = nat.height || 400;
    const instance = panzoom(container, { maxZoom: 5, minZoom: 0.1, smoothScroll: false, zoomDoubleClickSpeed: 1,
      beforeWheel(e) { const vp = e.target.closest(".diagram-viewport"); return !(vp && vp.classList.contains("pz-active")); } });
    instances.set(viewport, { instance, container, sw, sh });
    viewport.addEventListener("click", () => {
      document.querySelectorAll(".diagram-viewport.pz-active").forEach(v => v.classList.remove("pz-active"));
      viewport.classList.add("pz-active");
    });
    autoSizeViewport(viewport, sw, sh);
    fit(viewport, instance, sw, sh);
  }
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".diagram-viewport") && !e.target.closest(".diagram-toolbar"))
      document.querySelectorAll(".diagram-viewport.pz-active").forEach(v => v.classList.remove("pz-active"));
  });
  window.resetDiagram = (btn) => {
    const vp = btn.closest(".diagram-wrap").querySelector(".diagram-viewport");
    const d = instances.get(vp); if (!d) return;
    autoSizeViewport(vp, d.sw, d.sh);
    fit(vp, d.instance, d.sw, d.sh);
  };
  window.toggleFullscreen = (btn) => {
    const wrap = btn.closest(".diagram-wrap");
    const fs = wrap.classList.toggle("fullscreen");
    btn.textContent = fs ? "Exit" : "Fullscreen";
    document.body.style.overflow = fs ? "hidden" : "";
    const vp = wrap.querySelector(".diagram-viewport");
    if (fs) { vp.classList.add("pz-active"); vp.style.height = ""; }
    const d = instances.get(vp); if (!d) return;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (!fs) autoSizeViewport(vp, d.sw, d.sh);
      fit(vp, d.instance, d.sw, d.sh, fs ? 3.0 : 1.0);
    }));
  };
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      const fs = document.querySelector(".diagram-wrap.fullscreen");
      if (fs) toggleFullscreen(fs.querySelector(".btn-fullscreen"));
    }
  });
});
</script>
</head><body>

<h1>TITLE</h1>
<p class="lede">One sentence: what this is and the problem it solves.</p>

<h2>Section</h2>
<p>…</p>

<div class="diagram-wrap">
  <div class="diagram-toolbar"><span>Scroll to zoom · drag to pan</span><span class="spacer"></span><button onclick="resetDiagram(this)">Reset</button></div>
  <div class="diagram-viewport"><div class="diagram-inner" data-mermaid="
flowchart LR
    A[Step] --> B[Step]
"></div></div>
</div>

</body></html>
```

## Why UMD scripts (not ES modules)

The scaffolding loads mermaid + panzoom as plain `<script src="…">` UMD bundles, not ES modules. Reason: ES module `import` over `file://` triggers a CORS error in browsers ("Unsafe attempt to load URL ... 'file:' URLs are treated as unique security origins"). UMD scripts have no such restriction, so the explainer opens directly with `open path/to/file.html` — no local server needed.

Inline scripts run during head parsing (before `<body>`), so the code wraps everything in `DOMContentLoaded` to ensure the diagram divs exist when querySelectorAll runs.

## Viewport sizing

The viewport height is set automatically after each diagram renders, based on the SVG's natural aspect ratio at fit scale. This means a square ER diagram doesn't sit stranded in a long-thin frame, and a wide LR flowchart doesn't get squished too short. Min 240px, max 720px. Don't set a fixed `height` on `.diagram-viewport` — let the JS handle it.

The natural SVG dimensions are captured **once** right after `mermaid.render()`, before panzoom takes over the transform. After that, every fit/reset/fullscreen call uses those stored constants — never re-reads `getBoundingClientRect()`. Re-reading is unsafe because bbox returns the panzoom-transformed size, which compounds previous scales each time and causes Reset/Fullscreen to drift or zoom in unexpectedly.

## Mermaid gotchas in `data-mermaid="…"`

The diagram source lives inside a double-quoted HTML attribute. Two collision hazards:

- **`erDiagram` relationship labels need quotes** but you can't use raw `"`. Write them as `&quot;...&quot;` — the browser decodes the entity, so mermaid sees a real double-quoted label. Single quotes (`'...'`) are NOT valid syntax for erDiagram labels.
- **Apostrophes are fine** in flowchart text (`Snapshot each candidate's row`) because the attribute is double-quoted. Don't switch the attribute to single-quoted — that breaks both apostrophes and any inner single quotes.
- `erDiagram` doesn't support `text[]` — use `text_array` (or `text` with a comment).
- `<br/>` works inside flowchart node labels for line breaks. Avoid `&lt;`/`&gt;` inside labels.

## Reference example

A working full file: `/Users/samhaskell/google-cloud/artemis/docs/harness-explainer.html`. Mirror its structure and length when in doubt.
