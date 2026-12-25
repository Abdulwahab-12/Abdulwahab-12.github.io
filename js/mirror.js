/* The two molecules at the top of the page.
   The descriptor maths follows Chiral3DEngine in ChiralDescriptorCalculator.py. */
{
  // ---------- descriptors ----------
  const { names, mols } = window.MOLECULES;
  const LABEL = {
    mass: 'mass', gasteiger_charge: 'Gasteiger charge', abs_gasteiger_charge: 'size of the Gasteiger charge',
    mmff_charge: 'MMFF charge', abs_mmff_charge: 'size of the MMFF charge', polarizability: 'polarizability',
    crippen_logP: 'logP', crippen_MR: 'molar refractivity', tpsa: 'polar surface area',
    labute_asa: 'surface area', estate: 'E-state index'
  };
  const triples = [];
  for (let i = 0; i < 11; i++) for (let j = i + 1; j < 11; j++) for (let k = j + 1; k < 11; k++) triples.push([i, j, k]);

  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = a => Math.hypot(a[0], a[1], a[2]);

  // atoms at most `bonds` bonds away from the stereocentre
  function near(mol, bonds) {
    const seen = new Set([mol.center]);
    let edge = [mol.center];
    for (let d = 0; d < bonds && edge.length; d++) {
      const next = [];
      for (const [a, b] of mol.bonds) for (const [p, q] of [[a, b], [b, a]])
        if (edge.includes(p) && !seen.has(q)) { seen.add(q); next.push(q); }
      edge = next;
    }
    return [...seen];
  }

  // one vector per property: atom positions, weighted by that property and added up
  function moments(mol, xyz, atoms) {
    const M = names.map(() => [0, 0, 0]);
    let total = 0;
    for (const i of atoms) {
      const p = xyz[i], m = mol.props[0][i], w = m * len(p);
      total += w;
      for (let c = 0; c < 3; c++) {
        M[0][c] += m * p[c] * w;
        for (let k = 1; k < 11; k++) M[k][c] += mol.props[k][i] * p[c];
      }
    }
    M[0] = total > 1e-12 ? M[0].map(v => v / total) : [0, 0, 0];
    return M;
  }

  function stp(a, b, c) {
    const size = (len(a) * len(b) * len(c)) ** (2 / 3);
    const v = dot(cross(a, b), c);
    return size > 0 ? v / size : v;
  }
  const all165 = M => triples.map(([i, j, k]) => stp(M[i], M[j], M[k]));
  window.cSTP = { near, moments, all165, triples };   // to try the maths in the browser console

  // ---------- page ----------
  const canvas = typeof document === 'undefined' ? null : document.getElementById('mirror');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    const $ = id => document.getElementById(id);
    const FACTS = [
      'The S form of ibuprofen is the one that relieves pain. Most tablets contain both.',
      'The S form of propranolol is by far the stronger beta blocker.',
      'The S form is L-tryptophan, the one found in proteins.',
      'The two forms of thalidomide turn into each other in the body, so giving only one does not avoid the harm.'
    ];
    // --dark and --light from the top of style.css
    const token = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim().match(/[0-9a-f]{2}/gi).map(v => parseInt(v, 16));
    const DARK = token('--dark'), LIGHT = token('--light');
    const HAND = {
      a: { ink: LIGHT, bg: DARK, hot: [255, 159, 69] },
      b: { ink: DARK, bg: LIGHT, hot: [217, 72, 15] }
    };
    const css = (c, d = c, t = 0) => `rgb(${c.map((v, i) => Math.round(v + (d[i] - v) * t)).join(' ')})`;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

    let mol, atoms, MA, valsA, valsB, shownA = new Array(165).fill(0), pick = 0;
    let R, turning = !still, visible = true, dragging = null, last = 0, box = null, W = 0, H = 0, upright = false;

    // rotate by small angles about the screen's vertical (yaw) and horizontal (pitch) axes
    function rotate(yaw, pitch) {
      const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
      const A = [[cy, 0, sy], [sp * sy, cp, -sp * cy], [-cp * sy, sp, cp * cy]];
      R = A.map(r => [0, 1, 2].map(c => r[0] * R[0][c] + r[1] * R[1][c] + r[2] * R[2][c]));
    }

    // start with the long axis of the molecule lying across the screen
    function faceOn(m) {
      const n = m.xyz.length, mid = [0, 1, 2].map(c => m.xyz.reduce((s, p) => s + p[c], 0) / n);
      const P = m.xyz.map(p => p.map((v, c) => v - mid[c]));
      const axis = skip => {
        let v = [0.6, 0.5, 0.62];
        for (let t = 0; t < 80; t++) {
          let w = [0, 0, 0];
          for (const p of P) { const d = dot(p, v); w = w.map((x, c) => x + d * p[c]); }
          if (skip) { const d = dot(w, skip); w = w.map((x, c) => x - d * skip[c]); }
          const l = len(w); v = w.map(x => x / l);
        }
        return v;
      };
      const x = axis(), y = axis(x);
      R = [x, y, cross(x, y)];
      m.mid = mid;
      m.reach = Math.max(...P.map(len));
      rotate(-0.55, 0.3);
    }

    function load(keepView) {
      const m = mols[+document.querySelector('[name=mol]:checked').value];
      if (m !== mol) { mol = m; faceOn(m); }
      atoms = new Set(near(mol, +document.querySelector('[name=ball]:checked').value));
      MA = moments(mol, mol.xyz, atoms);
      valsA = all165(MA);
      // the mirror image is computed from its own reflected coordinates, not by flipping the sign
      valsB = all165(moments(mol, mol.xyz.map(p => [-p[0], p[1], p[2]]), atoms));
      if (!keepView) {
        pick = valsA.reduce((best, v, i) => Math.abs(v) > Math.abs(valsA[best]) ? i : best, 0);
        $('desc').value = pick + 1;
      }
      $('fact').textContent = FACTS[mols.indexOf(mol)];
      say();
      wake();
    }

    const num = v => (v < 0 ? '−' : '+') + Math.abs(v).toFixed(3);
    function say() {
      const [i, j, k] = triples[pick].map(t => LABEL[names[t]]);
      $('desc-no').textContent = pick + 1;
      const s = `${i}, ${j} and ${k}`;
      $('desc-text').textContent = `${s[0].toUpperCase()}${s.slice(1)}: ${num(valsA[pick])} here, ${num(valsB[pick])} in the mirror.`;
    }

    function measure() {
      const r = canvas.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      W = r.width; H = r.height;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      upright = W < 760;                       // phone: the mirror lies flat between the two halves
      const pad = Math.max(16, W * 0.05);
      box = upright
        ? { a: { x: 0, y: 0, w: W, h: H / 2 - 70 }, b: { x: 0, y: H / 2 + 70, w: W, h: H / 2 - 70 },
            sa: { x: pad, y: H / 2 - 66, w: W - 2 * pad, h: 60 }, sb: { x: pad, y: H / 2 + 6, w: W - 2 * pad, h: 60 }, pad }
        : { a: { x: 0, y: 0, w: W / 2, h: H - 96 }, b: { x: W / 2, y: 0, w: W / 2, h: H - 96 },
            sa: { x: pad, y: H - 92, w: W / 2 - pad - 10, h: 84 }, sb: { x: W / 2 + 10, y: H - 92, w: W / 2 - pad - 10, h: 84 }, pad };
      wake();
    }

    function drawMol(hand) {
      const { ink, bg, hot } = HAND[hand], b = box[hand], m = mol;
      const room = upright ? Math.min(b.w * 0.40, b.h * 0.46) : Math.min(b.w * 0.40, b.h * 0.50);
      const s = room / (m.reach * 0.86);
      const cx = b.x + b.w * (upright ? 0.56 : 0.5), cy = b.y + b.h / 2;
      const fx = hand === 'b' && !upright ? -1 : 1, fy = hand === 'b' && upright ? 1 : -1;
      const at = p => {
        const q = p.map((v, c) => v - m.mid[c]);
        const x = dot(R[0], q), y = dot(R[1], q), z = dot(R[2], q), f = 26 / (26 - z);
        return [cx + fx * x * s * f, cy + fy * y * s * f, z, f];
      };
      const pts = m.xyz.map(at);
      const depth = z => Math.max(0, Math.min(0.42, (m.reach * 0.7 - z) / (m.reach * 1.4) * 0.42));
      const shade = (i, z) => css(ink, bg, atoms.has(i) ? depth(z) : 0.52 + depth(z) * 0.6);

      ctx.save(); ctx.beginPath();             // nothing crosses the mirror
      ctx.rect(b.x, upright ? (hand === 'a' ? 0 : H / 2) : 0, b.w, upright ? H / 2 : H); ctx.clip();

      const things = [];
      m.bonds.forEach(([p, q, order]) => things.push({ z: (pts[p][2] + pts[q][2]) / 2 - 0.05, p, q, order }));
      m.el.forEach((el, i) => things.push({ z: pts[i][2], i, el }));
      things.sort((u, v) => u.z - v.z);

      // the three vectors, and the box they span: its signed volume is the triple product
      const tri = triples[pick], centre = pts[m.center];
      const top = Math.max(...tri.map(t => len(MA[t]))) || 1;
      const tips = tri.map(t => {
        const l = len(MA[t]) || 1, k = m.reach * 0.54 * (0.5 + 0.5 * l / top) / l;
        return MA[t].map(v => v * k);
      });
      const [u, v, w] = tips, add = (...a) => [0, 1, 2].map(c => a.reduce((t, x) => t + x[c], 0)), o = [0, 0, 0];
      ctx.fillStyle = css(hot); ctx.globalAlpha = 0.13;
      for (const face of [[o, u, add(u, v), v], [o, v, add(v, w), w], [o, w, add(u, w), u],
        [w, add(u, w), add(u, v, w), add(v, w)], [u, add(u, v), add(u, v, w), add(u, w)], [v, add(v, w), add(u, v, w), add(u, v)]]) {
        ctx.beginPath();
        face.forEach((p, i) => { const q = at(p); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); });
        ctx.closePath(); ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.lineCap = 'round';
      const line = (x1, y1, x2, y2, width, colour) => {
        ctx.lineWidth = width; ctx.strokeStyle = colour;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      };
      for (const t of things) {
        if (t.el) {
          const [x, y, z, f] = pts[t.i], isC = t.i === m.center;
          const r = s * f * (t.el === 'H' ? 0.15 : t.el === 'C' ? 0.24 : 0.40) * (isC ? 1.7 : 1);
          ctx.beginPath(); ctx.arc(x, y, r + 1.5, 0, 7); ctx.fillStyle = css(bg); ctx.fill();
          ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = isC ? css(hot) : shade(t.i, z); ctx.fill();
          if (t.el !== 'C' && t.el !== 'H') {
            ctx.fillStyle = css(bg); ctx.font = `700 ${Math.max(9, r * 1.35)}px "Mona Sans", sans-serif`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t.el, x, y + r * 0.06);
          }
        } else {
          const [x1, y1, z1, f] = pts[t.p], [x2, y2] = pts[t.q];
          const thin = m.el[t.p] === 'H' || m.el[t.q] === 'H';
          const inside = atoms.has(t.p) && atoms.has(t.q) ? t.p : [t.p, t.q].find(i => !atoms.has(i));
          const wd = s * f * (thin ? 0.09 : 0.15), colour = shade(inside, (z1 + pts[t.q][2]) / 2);
          line(x1, y1, x2, y2, wd + 4, css(bg));
          if (t.order === 2) {
            const l = Math.hypot(x2 - x1, y2 - y1) || 1, g = s * f * 0.12, nx = -(y2 - y1) / l * g, ny = (x2 - x1) / l * g;
            line(x1 + nx, y1 + ny, x2 + nx, y2 + ny, wd * 0.72, colour);
            line(x1 - nx, y1 - ny, x2 - nx, y2 - ny, wd * 0.72, colour);
          } else line(x1, y1, x2, y2, wd, colour);
        }
      }
      for (const tip of tips) {
        const [x, y] = at(tip), [x0, y0] = centre, a = Math.atan2(y - y0, x - x0);
        line(x0, y0, x, y, 2.5, css(hot));
        ctx.beginPath(); ctx.moveTo(x + 5 * Math.cos(a), y + 5 * Math.sin(a));
        ctx.lineTo(x + 9 * Math.cos(a + 2.5), y + 9 * Math.sin(a + 2.5));
        ctx.lineTo(x + 9 * Math.cos(a - 2.5), y + 9 * Math.sin(a - 2.5)); ctx.fillStyle = css(hot); ctx.fill();
      }

      ctx.restore();

      // name and value
      const val = hand === 'a' ? valsA[pick] : valsB[pick], right = hand === 'b' && !upright;
      const tx = right ? W - box.pad : box.pad;
      const ty = upright ? (hand === 'a' ? b.y + 18 : b.y + b.h - 44) : b.y + b.h - 62;
      ctx.textAlign = right ? 'right' : 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = css(ink);
      ctx.font = '500 15px "Mona Sans", sans-serif';
      ctx.fillText(`(${hand === 'a' ? 'S' : 'R'})-${m.name.toLowerCase()}`, tx, ty);
      ctx.font = `700 ${upright ? 30 : 38}px "Mona Sans", sans-serif`;
      ctx.fillText(num(val), tx, ty + (upright ? 31 : 38));
    }

    function drawBars(hand) {
      const { ink, bg, hot } = HAND[hand], b = hand === 'a' ? box.sa : box.sb;
      const top = Math.max(...valsA.map(Math.abs)), step = b.w / 165, base = b.y + b.h / 2;
      ctx.fillStyle = css(ink, bg, 0.6); ctx.fillRect(b.x, base - 0.5, b.w, 1);
      for (let i = 0; i < 165; i++) {
        const v = (hand === 'a' ? shownA[i] : -shownA[i]) / top;
        const x = hand === 'b' && !upright ? b.x + b.w - (i + 1) * step : b.x + i * step;
        const h = Math.max(1, Math.abs(v) * (b.h / 2 - 2)), on = i === pick;
        ctx.fillStyle = on ? css(hot) : css(ink, bg, 0.12);
        const wd = on ? Math.max(3, step * 0.8) : Math.max(1, step * 0.68);
        ctx.fillRect(x + (step - wd) / 2, v > 0 ? base - h : base, wd, h);
      }
    }

    let queued = false;
    const wake = () => { if (!queued && visible) { queued = true; requestAnimationFrame(frame); } };
    function frame(now) {
      queued = false;
      if (!box || !W) return;
      const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
      if (turning && !dragging) rotate(dt * 0.32, 0);
      let moving = false;
      shownA = shownA.map((v, i) => {
        const d = valsA[i] - v;
        if (still || Math.abs(d) < 0.002) return valsA[i];
        moving = true; return v + d * Math.min(1, dt * 11 + 0.02);
      });
      ctx.clearRect(0, 0, W, H);
      drawMol('a'); drawMol('b'); drawBars('a'); drawBars('b');
      if (turning || moving) wake();
    }

    // ---------- input ----------
    function barAt(x, y) {
      for (const [hand, b] of [['a', box.sa], ['b', box.sb]])
        if (x >= b.x - 4 && x <= b.x + b.w + 4 && y >= b.y - 4 && y <= b.y + b.h + 4) {
          const i = Math.max(0, Math.min(164, Math.floor((x - b.x) / b.w * 165)));
          return hand === 'b' && !upright ? 164 - i : i;
        }
      return -1;
    }
    function choose(i) { if (i !== pick) { pick = i; $('desc').value = i + 1; say(); wake(); } }
    const spot = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };

    canvas.addEventListener('pointerdown', e => {
      const [x, y] = spot(e), i = barAt(x, y);
      if (i >= 0) return choose(i);
      const mirrored = upright ? y > H / 2 : x > W / 2;
      dragging = { x: e.clientX, y: e.clientY, sx: mirrored && !upright ? -1 : 1, sy: mirrored && upright ? -1 : 1 };
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', e => {
      if (dragging) {
        rotate((e.clientX - dragging.x) * 0.011 * dragging.sx, (e.clientY - dragging.y) * 0.011 * dragging.sy);
        dragging.x = e.clientX; dragging.y = e.clientY;
        return wake();
      }
      const i = barAt(...spot(e));
      canvas.style.cursor = i >= 0 ? 'pointer' : 'grab';
      if (i >= 0 && e.pointerType === 'mouse') choose(i);
    });
    for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { dragging = null; wake(); });

    $('mol-set').addEventListener('change', () => load());
    $('ball-set').addEventListener('change', () => load());
    $('desc').addEventListener('input', e => { pick = e.target.value - 1; say(); wake(); });

    const spin = $('spin');
    const label = () => { spin.textContent = turning ? 'Stop turning' : 'Start turning'; };
    spin.addEventListener('click', () => { turning = !turning; label(); last = performance.now(); wake(); });
    spin.removeAttribute('aria-pressed'); label();

    const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; last = performance.now(); wake(); });
    seen.observe(canvas);
    load();
    const sized = new ResizeObserver(measure);
    sized.observe(canvas);
    document.fonts?.ready.then(wake);
  }
}
