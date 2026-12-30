'use strict';
// Working figures for "Integral Monodromy of the Two-Dimensional Sunset Pencil".
// windings: the finest compatible partition for a list of masses, by the relations of the section on
//           fixed masses, and whether the finite index theorem applies to the list (at the first theorem).
// spheres:  the translates of the vanishing sphere for three edges, in the basis of the torus and the sphere
//           (at the theorem on intersection numbers).
function createPlateControls($, element) {
  const SVG = 'http://www.w3.org/2000/svg', READ = 'paper/sunset-monodromy/read/';
  let current = null;

  function drawn(name, attributes, text) {
    const el = document.createElementNS(SVG, name);
    for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, value);
    if (text !== undefined) el.textContent = text;
    return el;
  }
  // The buttons and sliders stay in place, and only their state changes, so that the keyboard focus is kept.
  function button(label, act) {
    const b = element('button', label);
    b.type = 'button';
    b.onclick = () => { act(); current.draw(); };
    return b;
  }
  function choice(row, items, get, set) {
    const buttons = items.map(([value, label]) => {
      const b = button(label, () => set(value));
      b.dataset.value = String(value);
      return b;
    });
    row.append(...buttons);
    return () => buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.value === String(get()))));
  }
  function slider(row, id, min, max, get, set) {
    const label = element('label', ''), input = element('input', ''), value = element('span', '');
    Object.assign(input, { type: 'range', id, min, max, step: 1 });
    label.htmlFor = id;
    input.oninput = () => { set(Number(input.value)); current.draw(); };
    row.append(label, input, value);
    return (name, shown) => {
      label.textContent = name;
      value.textContent = shown;
      input.value = String(get());
      input.setAttribute('aria-valuetext', shown);
    };
  }
  function rows(body, data) {
    body.replaceChildren(...data.map(cells => {
      const row = element('tr', '');
      row.append(...cells.map(value => element('td', String(value))));
      return row;
    }));
  }
  const signed = n => (n < 0 ? '−' : '') + Math.abs(n);
  const factorial = n => n < 2 ? 1 : n * factorial(n - 1);

  // ---- windings

  // Everything the figure says about one list of masses.
  function study(masses) {
    const values = [...new Set(masses)].sort((x, y) => x - y), counts = values.map(v => masses.filter(m => m === v).length);
    // All integral relations between the distinct masses with coefficients bounded by the multiplicities.
    const relations = [];
    (function extend(b, total) {
      if (b.length === values.length) {
        if (total === 0 && b.some(Boolean)) relations.push(b);
        return;
      }
      const n = counts[b.length];
      for (let c = -n; c <= n; c++) extend([...b, c], total + c * values[b.length]);
    })([], 0);
    // A set of masses splits off if each relation still holds on it alone. Such sets are closed under intersection
    // and complement, so the smallest one around each mass gives the finest compatible partition.
    const all = (1 << values.length) - 1, splits = [];
    for (let set = 1; set <= all; set++) {
      if (relations.every(b => b.reduce((sum, c, j) => sum + (set >> j & 1 ? c * values[j] : 0), 0) === 0)) splits.push(set);
    }
    const parts = [...new Set(values.map((_, j) => splits.filter(set => set >> j & 1).reduce((x, y) => x & y, all)))].map(set => {
      const members = values.map((_, j) => j).filter(j => set >> j & 1);
      return { values: members.map(j => values[j]), edges: members.reduce((sum, j) => sum + counts[j], 0) };
    });
    // The rank from the product of the polynomials 1 + x + ... + x^n_j.
    let product = [1];
    for (const n of counts) {
      const next = Array(product.length + n).fill(0);
      product.forEach((c, i) => { for (let k = 0; k <= n; k++) next[i + k] += c; });
      product = next;
    }
    const n = masses.length, rank = product.reduce((x, y) => x + y) - product[Math.floor(n / 2)] - product[Math.floor((n - 1) / 2)];
    const alone = parts.filter(part => part.edges === 1).length, odd = n % 2 === 1;
    return { values, counts, relations, parts, rank, odd, alone, applies: odd ? parts.length >= 2 : alone >= 2,
      distinct: values.length === n && !relations.length };
  }
  // A relation as an equation between two sums. One of b and -b is kept.
  function equation(values, b) {
    const side = sign => b.map((c, j) => c * sign > 0 ? (Math.abs(c) > 1 ? Math.abs(c) + '·' : '') + values[j] : '').filter(Boolean).join(' + ');
    return side(-1) + ' = ' + side(1);
  }

  const LISTS = [[1, 2, 4, 8, 16], [1, 2, 3, 10, 20], [1, 2, 3, 10, 20, 40], [1, 2, 3, 10], [1, 2, 3, 3]];
  const LETTERS = 'ABCDEF', MOST = 40;
  function windings(box) {
    box.innerHTML =
      '<p>Each arc is an edge with its mass. Arcs with the same letter lie in one part. The proof winds each part as a whole.</p>' +
      '<svg viewBox="0 0 460 232" role="img"></svg>' +
      '<p class="figure-result" role="status"></p>' +
      '<div class="figure-controls" data-row="lists" role="group" aria-label="Mass lists from the paper"></div>' +
      '<div class="figure-controls" data-row="edges" role="group" aria-label="Edge to change"></div>' +
      '<div class="figure-controls" data-row="mass"></div>' +
      '<div class="figure-controls" data-row="count" role="group" aria-label="Number of edges"></div>' +
      '<table><thead><tr><th>Part</th><th>Masses</th><th>Edges</th></tr></thead><tbody></tbody></table>' +
      '<p data-line="relations"></p><p data-line="rank"></p>' +
      '<p><a data-passage href="' + READ + '#th:ext">Read the condition on the parts →</a></p>';
    const q = part => box.querySelector(part);
    let masses = [...LISTS[0]], edge = 0;
    const lists = choice(q('[data-row=lists]'), LISTS.map(list => [list.join(','), list.join(', ')]), () => masses.join(','),
      v => { masses = v.split(',').map(Number); edge = Math.min(edge, masses.length - 1); });
    const edges = [...LETTERS].map((_, i) => button('', () => { edge = i; }));
    q('[data-row=edges]').append(...edges);
    const mass = slider(q('[data-row=mass]'), 'mass', 1, MOST, () => masses[edge], v => { masses[edge] = v; });
    const more = button('Add an edge', () => { if (masses.length < 6) { masses.push(1); edge = masses.length - 1; } });
    const fewer = button('Remove the last edge', () => { if (masses.length > 3) { masses.pop(); edge = Math.min(edge, masses.length - 1); } });
    q('[data-row=count]').append(more, fewer);

    function draw() {
      const found = study(masses), n = masses.length;
      const part = m => found.parts.findIndex(p => p.values.includes(m));
      lists();
      edges.forEach((b, i) => {
        b.hidden = i >= n;
        b.textContent = 'Edge ' + (i + 1);
        b.setAttribute('aria-pressed', String(i === edge));
      });
      mass('Mass of edge ' + (edge + 1), String(masses[edge]));
      more.setAttribute('aria-disabled', String(n === 6));
      fewer.setAttribute('aria-disabled', String(n === 3));

      const svg = q('svg'), middle = 116;
      svg.replaceChildren();
      masses.forEach((m, i) => {
        const lift = (i - (n - 1) / 2) * 38, single = found.parts[part(m)].edges === 1;
        svg.append(drawn('path', { d: 'M40 ' + middle + 'Q230 ' + (middle + 2 * lift) + ' 420 ' + middle,
          class: (single ? 'alone' : 'tied') + (i === edge ? ' chosen' : '') }));
      });
      masses.forEach((m, i) => {
        const y = middle + (i - (n - 1) / 2) * 38;
        svg.append(drawn('rect', { x: 198, y: y - 11, width: 64, height: 22, class: 'patch' }), drawn('text', { x: 230, y }, m + ' · ' + LETTERS[part(m)]));
      });
      for (const cx of [40, 420]) svg.append(drawn('circle', { cx, cy: middle, r: 5, class: 'vertex' }));
      svg.setAttribute('aria-label', n + ' arcs between two vertices, with masses and parts ' + masses.map(m => m + ' in ' + LETTERS[part(m)]).join(', ') + '.');

      const need = found.odd ? 'at least two parts' : 'at least two parts with a single edge';
      const have = found.odd ? found.parts.length + (found.parts.length === 1 ? ' part' : ' parts') : found.alone + ' with a single edge';
      const result = q('.figure-result');
      result.classList.toggle('figure-cool', found.applies);
      result.classList.toggle('figure-warm', !found.applies);
      result.textContent = found.distinct ? 'All subset sums are distinct. Every edge is a part of its own, and the group has finite index.'
        : found.applies ? 'Some subset sums coincide, but the condition holds: ' + n + ' edges need ' + need + ', and there are ' + have + '. The group has finite index.'
          : 'The condition fails: ' + n + ' edges need ' + need + ', and there ' + (found.odd && found.parts.length === 1 || !found.odd && found.alone === 1 ? 'is ' : 'are ') + have + '. The theorem then says nothing about the index.';
      rows(q('tbody'), found.parts.map((p, i) => [LETTERS[i], p.values.join(', '), p.edges]));

      const seen = found.relations.filter(b => b.find(Boolean) < 0).sort((x, y) => {
        const size = b => b.reduce((sum, c) => sum + Math.abs(c), 0);
        return size(x) - size(y);
      });
      q('[data-line=relations]').textContent = seen.length
        ? 'Relations with allowed coefficients: ' + seen.slice(0, 3).map(b => equation(found.values, b)).join('; ') + (seen.length > 3 ? '; and ' + (seen.length - 3) + ' more' : '') + '.'
        : found.values.length < n ? 'No nontrivial relation between the distinct masses has allowed coefficients. Equal masses always lie in one part.' : 'No nontrivial relation between the masses has allowed coefficients.';
      q('[data-line=rank]').textContent = 'The period rank is ' + found.rank + '. The integral pairing is ' + (found.odd ? 'alternating' : 'symmetric') + '.';
    }
    return { draw, save: () => ({ masses: [...masses], edge }), restore: s => { masses = [...s.masses]; edge = s.edge; draw(); } };
  }

  // ---- spheres

  // How the three edges fall into groups of equal mass. Equal masses wind together.
  const GROUPS = { distinct: ['All masses distinct', [1, 1, 1]], pair: ['Two masses equal', [2, 1]], equal: ['All masses equal', [3]] };
  const TURNS = 2;
  const chi = a => a.reduce((p, x) => p * (x + 1), 1) - 2 * a.reduce((p, x) => p * x, 1) + a.reduce((p, x) => p * (x - 1), 1);
  // The index of the translate lattice for an odd number of pairwise distinct masses, by the product in the theorem.
  function index(n) {
    const choose = (m, k) => k < 0 ? 0 : k === 0 ? 1 : choose(m, k - 1) * (m - k + 1) / k;
    let total = 1n;
    for (let k = 0; k <= (n - 3) / 2; k++) for (let i = 0; i <= k; i++) total *= BigInt((k + 2 - i) * (k + 1 - i)) ** BigInt(choose(n, i) - choose(n, i - 1));
    return total;
  }

  function spheres(box) {
    box.innerHTML =
      '<p>Three edges. Wind the mass coordinates and see where the sphere δ goes. The torus γ counts across, δ counts up.</p>' +
      '<svg viewBox="0 0 460 128" role="img"></svg>' +
      '<p class="figure-result" role="status"></p>' +
      '<div class="figure-controls" data-row="groups" role="group" aria-label="Equal masses"></div>' +
      '<div class="figure-controls" data-row="t0"></div><div class="figure-controls" data-row="t1"></div><div class="figure-controls" data-row="t2"></div>' +
      '<p data-line="products"></p><p data-line="line"></p>' +
      '<table><thead><tr><th>Edges, distinct masses</th><th>Index of the translate lattice</th></tr></thead><tbody></tbody></table>' +
      '<p><a data-passage href="' + READ + '#eq:chi">Read the polynomial behind these numbers →</a></p>';
    const q = part => box.querySelector(part);
    let group = 'distinct', turns = [1, 0, 0];
    const pressed = choice(q('[data-row=groups]'), Object.entries(GROUPS).map(([key, [name]]) => [key, name]), () => group, v => { group = v; });
    const sliders = [0, 1, 2].map(i => slider(q('[data-row=t' + i + ']'), 'turns' + i, -TURNS, TURNS, () => turns[i], v => { turns[i] = v; }));
    rows(q('tbody'), [3, 5, 7].map(n => [n, String(index(n)).replace(/\B(?=(\d{3})+$)/g, ' ')]));

    function draw() {
      pressed();
      const sizes = GROUPS[group][1], a = sizes.flatMap((size, j) => Array(size).fill(turns[j]));
      let from = 1;
      sizes.forEach((size, j) => {
        sliders[j]('Turns of ' + Array.from({ length: size }, (_, i) => 'm' + '₁₂₃'[from - 1 + i] + '²').join(' = '), signed(turns[j]));
        from += size;
      });
      [0, 1, 2].forEach(j => { q('[data-row=t' + j + ']').hidden = j >= sizes.length; });
      // (δ, δ_a) = -χ(a) for three edges and (δ, γ) = 1. Together with the pairings of all translates this gives δ_a = δ - χ(a) γ.
      const value = chi(a), step = group === 'distinct' ? 2 : sizes.reduce((p, n) => p * factorial(n), 1);
      const at = (across, up) => [230 + 17 * across, 88 - 46 * up];
      const svg = q('svg');
      svg.replaceChildren();
      for (let up = 0; up <= 1; up++) for (let across = -12; across <= 12; across++) {
        const [cx, cy] = at(across, up);
        svg.append(drawn('circle', { cx, cy, r: across % step ? 2 : 4, class: across % step ? 'missed' : 'reached' }));
      }
      const [x0, y0] = at(0, 0), [x1, y1] = at(-value, 1), [xd, yd] = at(0, 1);
      const arrow = (x, y, cls) => drawn('path', { d: 'M' + x0 + ' ' + y0 + 'L' + x + ' ' + y, class: cls });
      svg.append(arrow(xd, yd, 'home'), arrow(x1, y1, 'moved'), drawn('circle', { cx: x1, cy: y1, r: 7, class: 'image' }),
        drawn('text', { x: x0, y: y0 + 24 }, '0'), drawn('text', { x: at(1, 0)[0], y: y0 + 24 }, 'γ'), drawn('text', { x: at(-12, 0)[0], y: y0 + 24 }, '−12γ'),
        drawn('text', { x: at(12, 0)[0] - 6, y: y0 + 24 }, '12γ'),
        value ? drawn('text', { x: xd, y: yd - 22, class: 'quiet' }, 'δ') : drawn('text', { x: xd, y: yd - 22 }, 'δ and its image'),
        ...(value ? [drawn('text', { x: x1, y: yd - 22 }, 'image')] : []));
      svg.setAttribute('aria-label', 'Points with whole coordinates in γ and δ. The generated points are those whose γ coordinate is a multiple of ' + step +
        '. The image of δ stands at ' + signed(-value) + ' across and 1 up.');
      const move = value ? 'The sphere moves to δ ' + (value > 0 ? '− ' : '+ ') + Math.abs(value) + 'γ.' : 'The sphere returns to δ.';
      q('.figure-result').textContent = move + ' Its intersection number (δ, δₐ) is ' + signed(-value) + '.';
      const plus = a.map(x => signed(x + 1)), mid = a.map(signed), minus = a.map(x => signed(x - 1)), times = list => list.map(x => x.startsWith('−') ? '(' + x + ')' : x).join('·');
      q('[data-line=products]').textContent = 'χ(a) = ' + times(plus) + ' − 2·' + times(mid) + ' + ' + times(minus) + ' = ' + signed(value) + ', for a = (' + mid.join(', ') + ').';
      q('[data-line=line]').textContent = 'The translates generate exactly the multiples of ' + step + 'γ on the torus line. They never reach γ itself.';
    }
    return { draw, save: () => ({ group, turns: [...turns] }), restore: s => { group = s.group; turns = [...s.turns]; draw(); } };
  }

  const scenes = { windings, spheres };
  const captions = {
    windings: 'Solid arcs belong to parts with a single edge, dashed arcs to larger parts. The figure tests all relations \\(\\sum_j b_ja_j=0\\) with \\(|b_j|\\le n_j\\), where \\(n_j\\) edges have the mass \\(a_j\\). It prints up to three of them and shows the finest compatible partition. It covers three to six edges with whole masses up to 40. It tests the condition of the theorem. It does not compute the group.',
    spheres: 'Large points belong to the lattice generated by the translates of \\(\\delta\\), small ones do not. With three edges the period lattice has rank two and basis \\(\\gamma,\\delta\\). The windings are changes of the masses and need not come from loops of \\(s\\). The table evaluates the index formula of the theorem, which is stated for an odd number of pairwise distinct masses.',
  };
  return {
    show(scene) {
      current = null;
      if (!scenes[scene]) return;
      const box = element('div', '', 'figure-body smn');
      $('model').replaceChildren(box);
      $('caption').textContent = captions[scene];
      current = scenes[scene](box);
      current.scene = scene;
      current.draw();
    },
    save: () => current ? { scene: current.scene, state: current.save() } : null,
    restore(scene, saved) { if (current && saved?.scene === scene) current.restore(saved.state); },
  };
}
