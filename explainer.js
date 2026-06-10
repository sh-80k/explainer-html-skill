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
