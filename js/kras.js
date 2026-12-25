/* The KRAS chart. Numbers are in data/kras.js. */
{
  const svg = document.getElementById('kras'), read = document.getElementById('kras-read');
  const VIEW = {
    pocket: { data: window.KRAS.pocket, from: 0, to: 100, max: 250, ticks: [0, 50, 100, 150, 200, 250], marks: [0, 25, 50, 75, 100],
      unit: 'Pocket volume in Å³', across: 'Time in nanoseconds', bands: [],
      say: (x, a, b) => `At ${x} ns: ${a ? Math.round(a) + ' Å³' : 'closed'} with GDP, ${b ? Math.round(b) + ' Å³' : 'closed'} without.` },
    flex: { data: window.KRAS.flex, from: 1, to: 169, max: 0.8, ticks: [0, 0.2, 0.4, 0.6, 0.8], marks: [1, 40, 80, 120, 169],
      unit: 'Fluctuation (RMSF) in nm', across: 'Residue number', bands: [[30, 40, 'Switch I'], [60, 76, 'Switch II']],
      say: (x, a, b) => `Residue ${x}: ${a.toFixed(2)} nm with GDP, ${b.toFixed(2)} nm without.` }
  };
  let view = 'pocket', at = null;

  function draw() {
    const v = VIEW[view], w = svg.clientWidth, h = 330;
    if (!w) return;
    const L = 40, Rt = w - 8, T = 30, B = h - 44, n = v.data.gdp.length;
    const x = i => L + (i - v.from) / (v.to - v.from) * (Rt - L), y = d => B - d / v.max * (B - T);
    const path = a => 'M' + a.map((d, i) => `${x(v.from + i).toFixed(1)} ${y(d).toFixed(1)}`).join('L');
    let out = `<text x="0" y="14">${v.unit}</text>`;
    for (const [a, b, name] of v.bands)
      out += `<rect x="${x(a)}" y="${T}" width="${x(b) - x(a)}" height="${B - T}" class="band"/><text x="${(x(a) + x(b)) / 2}" y="${T + 14}" text-anchor="middle">${name}</text>`;
    for (const t of v.ticks) out += `<line x1="${L}" x2="${Rt}" y1="${y(t)}" y2="${y(t)}" class="${t ? 'grid' : 'zero'}"/><text x="${L - 8}" y="${y(t) + 4}" text-anchor="end">${t}</text>`;
    for (const t of v.marks) out += `<text x="${x(t)}" y="${B + 19}" text-anchor="${t === v.to ? 'end' : t === v.from ? 'start' : 'middle'}">${t}</text>`;
    out += `<text x="${(L + Rt) / 2}" y="${h - 4}" text-anchor="middle">${v.across}</text>`;
    out += `<path d="${path(v.data.free)}" class="free"/><path d="${path(v.data.gdp)}" class="gdp"/>`;
    if (at !== null) {
      const i = Math.max(0, Math.min(n - 1, at)), g = v.data.gdp[i], f = v.data.free[i], X = x(v.from + i);
      out += `<line x1="${X}" x2="${X}" y1="${T}" y2="${B}" class="cross"/><circle cx="${X}" cy="${y(f)}" r="5" class="free"/><circle cx="${X}" cy="${y(g)}" r="5" class="gdp"/>`;
      read.textContent = v.say(v.from + i, g, f);
    } else read.textContent = 'Move over the chart to read a value.';
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.innerHTML = out;
  }

  const follow = e => {
    const r = svg.getBoundingClientRect(), v = VIEW[view], n = v.data.gdp.length;
    at = Math.max(0, Math.min(n - 1, Math.round((e.clientX - r.left - 40) / (r.width - 48) * (n - 1))));
    draw();
  };
  svg.addEventListener('pointermove', follow);
  svg.addEventListener('pointerdown', follow);
  svg.addEventListener('pointerleave', () => { at = null; draw(); });
  svg.addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    at = Math.max(0, Math.min(VIEW[view].data.gdp.length - 1, (at ?? 0) + d));
    draw();
  });
  document.getElementById('kras-set').addEventListener('change', e => { view = e.target.value; at = null; draw(); });
  const sized = new ResizeObserver(draw);
  sized.observe(svg);
}
