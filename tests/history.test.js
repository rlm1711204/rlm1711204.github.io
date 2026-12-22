// Run with node --test tests/history.test.js
const { test, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
global.localStorage = { setItem() {} };
const Store = require('../js/store.js');

beforeEach(() => {
  Store.replaceAll(Store.emptyData());
  Store.setMasked(true);
});
const salary = (date, amount, extra) => Store.add({ type: 'income', category: 'Salary', date, amount, ...extra });

test('matches include loans and gifts, with salary summed once per matching month', () => {
  salary('2026-12-01', 60000);
  salary('2026-12-05', 10000);
  salary('2026-11-01', 50000);
  salary('2026-10-01', 50000); // no matches
  Store.add({ type: 'income', category: 'Bonus', amount: 5000, date: '2026-12-01' });
  const matches = Store.addMany([
    { type: 'lent', amount: 500, date: '2026-12-20' },
    { type: 'lent', amount: 5000, date: '2026-12-12' },
    { type: 'lent', amount: 40000, date: '2026-12-12' },
    { type: 'expense', amount: 400, date: '2026-11-20' },
    { type: 'expense', amount: 200, date: '2026-11-14' },
  ]);
  const { months, total } = Store.historyTotals(matches);
  assert.deepEqual([...months.keys()], ['2026-12', '2026-11']);
  assert.deepEqual(months.get('2026-12'), { amount: 45500, salary: 70000, percent: 65, count: 3, incoming: 0 });
  assert.equal(months.get('2026-11').percent, 1.2);
  assert.deepEqual(total, { amount: 46100, salary: 120000, percent: 38.42, count: 5, incoming: 0 });
});

test('separate years, private and deleted salary, incomplete coverage and percentages above 100', () => {
  salary('2025-12-01', 50000, { private: true });
  Store.remove(salary('2025-12-01', 60000).id);
  salary('2026-12-01', 100);
  const matches = Store.addMany([
    { type: 'expense', amount: 123.45, date: '2026-12-20' },
    { type: 'saving', amount: 100, date: '2025-12-20' },
  ]);
  const result = Store.historyTotals(matches);
  assert.equal(result.months.size, 2);
  assert.equal(result.months.get('2026-12').percent, 123.45);
  assert.equal(result.months.get('2025-12').percent, null);
  assert.equal(result.missing, 1);
  assert.equal(result.total.percent, null);
  assert.equal(result.total.amount, 223.45);
  Store.setMasked(false);
  assert.equal(Store.historyTotals(matches).total.salary, 50100);
});

test('incoming and outgoing matches both count, preserving paise', () => {
  const matches = Store.addMany([
    { type: 'got_back', amount: 0.1, date: '2026-11-12' },
    { type: 'paid_back', amount: 0.2, date: '2026-11-13' },
  ]);
  const { total } = Store.historyTotals(matches);
  assert.equal(total.amount, 0.3);
  assert.equal(total.incoming, 0.1);
  assert.equal(total.percent, null);
  assert.equal(Store.historyTotals([]).months.size, 0);
});
