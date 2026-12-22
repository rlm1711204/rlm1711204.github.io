// Run with node --test tests/spending-tag.test.js
const { report, summary, previousMonth } = require('../js/spending-tag.js');
const month = '2026-01';
const entry = (type, amount, category = '', extra = {}) => ({ date: month + '-12', type, amount, category, ...extra });
const income = entry('income', 10000);
const loan = entry('lent', 10001);
const saving = entry('saving', 2000);
const food = n => entry('expense', n, 'Food');
const emi = n => entry('expense', n, 'EMI & Loans');
const rent = n => entry('expense', n, 'Rent');
function check(ok, name) {
  if (!ok) throw new Error(name);
}
function expectTags(rows, ...expected) {
  const result = report(rows, month);
  check([result.tag, ...result.others].join('|') === expected.join('|'), expected.join(', '));
  check(result.facts.length === 4 && result.goal && result.tips.length === 2, 'complete advice');
}

expectTags([income, loan], 'Friendly Banker');
expectTags([emi(40.01), rent(59.99)], 'EMI Warrior');
expectTags([income, saving], 'Super Saver');
expectTags([food(25.01), rent(74.99)], 'Foodie');
expectTags([income, entry('lent', 10000), entry('saving', 1999.99), emi(40), food(25), rent(35)], 'Balanced Planner');
expectTags([income, loan, saving, emi(50), food(30), rent(20)], 'Friendly Banker', 'EMI Warrior', 'Super Saver', 'Foodie');
expectTags([income, saving, food(60), emi(50)], 'EMI Warrior', 'Super Saver', 'Foodie');
expectTags([saving], 'Balanced Planner');
expectTags([loan], 'Friendly Banker');
expectTags([entry('borrowed', 9999)], 'Balanced Planner');
check(report([], month).empty, 'empty month');
check(previousMonth(month) === '2025-12', 'January rollover');

const rows = [
  { ...food(300), private: true, note: 'PRIVATE_NOTE', person: 'PRIVATE_PERSON', member: 'PRIVATE_MEMBER' },
  { ...rent(200), date: '2025-12-22' }, { ...emi(500), bill: true }, { ...rent(999), deleted: true },
  entry('borrowed', 50), entry('got_back', 100), entry('paid_back', 10), loan, saving,
];
const totals = summary(rows, month);
check(totals.spent === 30000 && totals.food === 30000 && totals.emi === 0, 'expense-only totals in paise');
check(totals.given === 1000100 && totals.income === 0 && totals.saved === 200000, 'separate cash flows');
const result = report(rows, month);
check(result.comparison.includes('50%'), 'previous spending comparison');
check(!/PRIVATE_|NaN|Infinity/.test(JSON.stringify(result)), 'privacy and zero income');
check(!/NaN|Infinity/.test(JSON.stringify(report([rent(10)], month))), 'zero prior spending');
console.log('Spending tags, thresholds, priority, comparison and privacy passed');
