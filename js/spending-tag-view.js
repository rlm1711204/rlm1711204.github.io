/* Isolated view for the Home tag button. Only the aggregate report is rendered. */
(function () {
  'use strict';
  const button = document.getElementById('spending-tag');
  const dialog = document.getElementById('tag-sheet');
  const month = document.getElementById('tag-month');
  const result = document.getElementById('tag-result');
  const key = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  const label = ym => new Date(ym + '-01T12:00:00').toLocaleString('en-IN', { month: 'long', year: 'numeric' });

  // Each centre symbol sits inside the same ribbon medallion.
  const symbols = {
    'Friendly Banker': 'M19 30h6l5 3h7a3 3 0 0 1 0 6h-9 M19 38l12 5 16-10q1-5-4-4l-4 3 M32 26l-6-6c-4-5 3-9 6-4 3-5 10-1 6 4Z',
    'EMI Warrior': 'M32 14l12 5v10q0 9-12 15-12-6-12-15V19Z M26 28l4 4 8-9',
    'Super Saver': 'M32 42V27Q19 28 19 16q13 0 13 11 M32 33q0-14 14-14-1 14-14 14 M23 42h18',
    'Foodie': 'M17 29h30q-3 12-15 12T17 29Z M26 43h12 M25 24q-4-4 0-8 M32 24q-4-4 0-9 M39 24q-4-4 0-8',
    'Balanced Planner': 'M32 15v27 M25 42h14 M20 21h24 M22 21l-6 12q6 6 12 0Z M42 21l-6 12q6 6 12 0Z',
  };
  function badge(tag) {
    return `<svg class="tag-badge" viewBox="0 0 64 76" aria-hidden="true">
      <path fill="currentColor" d="M16 43h32l6 29-12-6-7 8-3-22-3 22-7-8-12 6Z"/>
      <path fill="var(--accent-soft)" stroke="currentColor" stroke-width="2" d="M32 2l10 4 10 2 5 10 3 11-4 10-5 10-10 2-9 5-9-5-10-2-5-10-4-10 3-11 5-10 10-2Z"/>
      <circle cx="32" cy="29" r="21" fill="var(--surface)"/>
      <path d="${symbols[tag]}" fill="none" stroke="var(--ink)" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>
    </svg>`;
  }

  function render() {
    const r = SpendingTag.report(Store.active(), month.value);
    const comparison = `<div class="tag-compare">Spending vs ${label(SpendingTag.previousMonth(month.value))}
      <strong>${r.comparison}</strong></div>`;
    if (r.empty) {
      result.innerHTML = `<p>No tag yet. Record income, spending, savings or lending for this month to see your tag.</p>${comparison}`;
      return;
    }
    result.innerHTML = `<div class="tag-award">
        ${badge(r.tag)}
        <div><strong>${r.tag}</strong><div>${r.line}</div></div>
      </div>
      ${r.others.length ? '<div class="tag-chips">' + r.others.map(t => '<span>' + t + '</span>').join('') + '</div>' : ''}
      ${comparison}
      <h3>Why you earned it</h3>
      <ul>${r.facts.map(f => '<li>' + f + '</li>').join('')}</ul>
      <h3>Upgrade goal</h3>
      <p>${r.goal}</p>
      <ul>${r.tips.map(t => '<li>' + t + '</li>').join('')}</ul>`;
  }

  button.addEventListener('click', () => {
    const today = new Date();
    const current = key(today);
    const months = new Set();
    for (let i = 0; i < 12; i++) months.add(key(new Date(today.getFullYear(), today.getMonth() - i, 1)));
    for (const t of Store.active()) {
      if (/^\d{4}-(0[1-9]|1[0-2])-\d{2}$/.test(t.date)) months.add(t.date.slice(0, 7));
    }
    month.replaceChildren(...Array.from(months).sort().reverse().map(ym => new Option(label(ym), ym)));
    month.value = current;
    render();
    dialog.showModal();
    dialog.scrollTop = 0;
  });
  month.addEventListener('change', render);
  Store.onChange(() => { if (dialog.open) render(); });
  button.hidden = false;
})();
