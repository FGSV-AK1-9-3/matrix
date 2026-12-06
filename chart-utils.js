/* Shared chart helpers. Load BEFORE any page script that builds a chart.
   Colours always come from the :root tokens in custom.css. */
// Colours come from custom.css (:root tokens); never hardcode them here.
window.theme = {
  get: (name) =>
    getComputedStyle(document.documentElement).getPropertyValue(name).trim(),
  rgba: (rgbVar, alpha) => `rgba(${theme.get(rgbVar)}, ${alpha})`,
};

// Makes a <canvas> chart usable without a mouse: focusable, labelled,
// and the tooltip can be stepped through with the arrow keys.
// elementsAt(i, chart) → Chart.js active elements for step i.
window.makeChartAccessible = function (
  canvas,
  { label, describedBy, count, elementsAt },
) {
  if (!canvas || canvas.dataset.a11y) return;
  canvas.dataset.a11y = 'true';
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', label);
  if (describedBy) canvas.setAttribute('aria-describedby', describedBy);

  let idx = 0;
  const show = () => {
    const chart = Chart.getChart(canvas);
    if (!chart) return;
    const els = elementsAt(idx, chart);
    const point = chart.getDatasetMeta(els[0].datasetIndex).data[els[0].index];
    if (!point) return;
    chart.setActiveElements(els);
    chart.tooltip.setActiveElements(els, { x: point.x, y: point.y });
    chart.update('none');
  };
  const hide = () => {
    const chart = Chart.getChart(canvas);
    if (!chart) return;
    chart.setActiveElements([]);
    chart.tooltip.setActiveElements([], { x: 0, y: 0 });
    chart.update('none');
  };
  canvas.addEventListener('focus', show);
  canvas.addEventListener('blur', hide);
  canvas.addEventListener('keydown', (e) => {
    const chart = Chart.getChart(canvas);
    const n = chart ? count(chart) : 1;
    const keys = {
      ArrowRight: () => Math.min(n - 1, idx + 1),
      ArrowUp: () => Math.min(n - 1, idx + 1),
      ArrowLeft: () => Math.max(0, idx - 1),
      ArrowDown: () => Math.max(0, idx - 1),
      Home: () => 0,
      End: () => n - 1,
    };
    if (!keys[e.key]) return;
    e.preventDefault();
    idx = keys[e.key]();
    show();
  });
};
