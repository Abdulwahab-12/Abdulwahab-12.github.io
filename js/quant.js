/* The graphics card chooser and the comparison below it. Numbers are in data/quant.js. */
{
  const { cards, diff } = window.QUANT;
  const table = document.getElementById('fit'), svg = document.getElementById('diff');
  const NAME = { int8_ao: '8-bit integer', nf4: '4-bit NF4', nf4dq: '4-bit NF4, double', fp4: '4-bit FP4' };
  let version = 'nf4';

  function showCard() {
    const card = cards[document.querySelector('[name=card]:checked').value];
    table.style.setProperty('--card', card.gb);
    for (const row of table.tBodies[0].rows) {
      const s = card.sec[row.dataset.v];
      row.classList.toggle('no', s === null);
      row.querySelector('.sec').textContent = s === null ? 'Does not fit' : s === true ? 'Fits, not timed' : s.toFixed(1) + ' s';
    }
  }

  function drawDiff() {
    const w = svg.clientWidth, h = 176;
    if (!w) return;
    const left = 92, right = w - 58, lo = -4, hi = 2;
    const x = v => left + (v - lo) / (hi - lo) * (right - left);
    const signed = v => (Math.abs(v) < 0.05 ? '' : v < 0 ? '−' : '+') + Math.abs(v).toFixed(1);
    let out = '';
    for (const t of [-4, -3, -2, -1, 0, 1, 2])
      out += `<line x1="${x(t)}" x2="${x(t)}" y1="8" y2="140" class="${t ? 'grid' : 'zero'}"/><text x="${x(t)}" y="158" text-anchor="middle">${t ? signed(t).replace('.0', '') : 'same'}</text>`;
    diff[version].forEach(([k, d, a, b], i) => {
      const y = 24 + i * 34;
      out += `<text x="0" y="${y + 5}" class="row">${k === 1 ? 'First answer' : 'Top ' + k}</text>
        <line x1="${x(a)}" x2="${x(b)}" y1="${y}" y2="${y}" class="range"/><circle cx="${x(d)}" cy="${y}" r="6" class="dot"/>
        <text x="${w}" y="${y + 5}" text-anchor="end" class="row">${signed(d)}</text>
        <title>${k === 1 ? 'First answer' : 'Top ' + k}: ${signed(d)} points, 95% interval ${signed(a)} to ${signed(b)}</title>`;
    });
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.innerHTML = out;
    document.getElementById('diff-title').textContent = NAME[version] + ' against the original, many ranked answers';
  }

  document.getElementById('card-set').addEventListener('change', showCard);
  table.addEventListener('click', e => {
    const row = e.target.closest('tr'), button = row?.querySelector('button');
    if (!button) return;
    version = row.dataset.v;
    table.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === button));
    drawDiff();
  });
  showCard();
  const sized = new ResizeObserver(drawDiff);
  sized.observe(svg);
}
