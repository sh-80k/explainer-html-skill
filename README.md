# explainer-html

A [Claude Code](https://claude.com/claude-code) skill that writes a single-page HTML explainer for a system, schema, or flow — prose plus optional pan/zoom [Mermaid](https://mermaid.js.org/) diagrams, no build step, opens straight from disk.

## Install

Clone into your personal skills directory, naming the folder `explainer-html`:

```bash
git clone git@github.com:sh-80k/explainer-html-skill.git ~/.claude/skills/explainer-html
```

For a single project instead of globally, clone into that project's `.claude/skills/explainer-html` instead.

## Use

Ask Claude for an "explainer" (or run `/explainer-html <what to document>`). Claude assembles the page from this skill's files and ends by running `open <path>` so it shows up locally.

## What you get

- **One file.** Styling inlined; diagram libraries load from a CDN at view time. Email it, commit it, host it.
- **Opens locally.** No server — the libraries load as UMD scripts, which work over `file://`.
- **Diagrams are optional.** A text-only explainer is a valid result; diagrams appear only where they earn their place (schema, branching flow, cross-system order).

## Files

| File | Role |
|------|------|
| `SKILL.md` | Instructions, writing principles, scaffold, gotchas |
| `explainer.css` | Page + diagram-frame styling |
| `explainer.js` | Render, pan/zoom, fullscreen (diagram docs only) |
| `diagram-block.html` | Markup copied once per diagram |
