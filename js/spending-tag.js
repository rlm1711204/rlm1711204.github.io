/* My Spending Tag. Read-only monthly aggregates in integer paise. */
(function (root) {
  'use strict';

  function previousMonth(ym) {
    const [year, month] = ym.split('-').map(Number);
    return month === 1 ? (year - 1) + '-12' : year + '-' + String(month - 1).padStart(2, '0');
  }

  // Aggregate only numbers. Never pass records or free text into the view.
  function summary(entries, ym) {
    const s = { hasEntries: false, spent: 0, income: 0, given: 0, saved: 0, emi: 0, food: 0 };
    for (const t of entries) {
      if (t.deleted || t.bill || !t.date || t.date.slice(0, 7) !== ym) continue;
      const amount = Math.round(t.amount * 100);
      if (!Number.isSafeInteger(amount) || amount <= 0) continue;
      s.hasEntries = true;
      if (t.type === 'income') s.income += amount;
      if (t.type === 'lent') s.given += amount;
      if (t.type === 'saving') s.saved += amount;
      if (t.type === 'expense') {
        s.spent += amount;
        if (t.category === 'EMI & Loans') s.emi += amount;
        if (t.category === 'Food') s.food += amount;
      }
    }
    return s;
  }

  function tags(s) {
    const matches = [];
    if (s.given > s.income) matches.push('Friendly Banker');
    if (5 * s.emi > 2 * s.spent) matches.push('EMI Warrior');
    if (s.income > 0 && 5 * s.saved >= s.income) matches.push('Super Saver');
    if (4 * s.food > s.spent) matches.push('Foodie');
    return matches.length ? matches : ['Balanced Planner'];
  }

  const money = n => '₹' + (n / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  const pct = (n, d) => (100 * n / d).toLocaleString('en-IN', { maximumFractionDigits: 2 }) + '%';

  function coaching(tag, s) {
    switch (tag) {
      case 'Friendly Banker':
        return ['You lent more than came in this month.',
          s.income ? 'Keep new lending within ' + money(s.income) + ' next month if income stays the same.'
            : 'Pause new lending until you have income to cover it.',
          'Set aside rent and bills before lending.',
          'Check the People tab and agree on a repayment date for each open loan.'];
      case 'EMI Warrior':
        return ['Loan instalments take a large share of your spending.',
          'Bring instalments down to 40% of expenses or less as loans end.',
          'Reserve each instalment on payday so you can pay it on time.',
          'Wait for an existing loan to end before taking on another EMI.'];
      case 'Super Saver':
        return ['You set aside at least a fifth of your income.',
          'Aim to save ' + money(Math.max(s.saved, Math.ceil(s.income / 4))) + ' next month if income stays the same.',
          'Schedule a savings transfer for payday.',
          'Move part of it into an emergency fund until it covers three months of essentials.'];
      case 'Foodie':
        // Holding other expenses fixed, food / (other + food) <= 25%.
        return ['Food accounts for over a quarter of your spending.',
          s.spent === s.food ? 'Try one fewer takeaway next week and compare your food total.'
            : 'Aim for 25% or less on food. With other expenses unchanged, that’s up to ' + money(Math.floor((s.spent - s.food) / 3)) + '.',
          'Plan two home-cooked meals before ordering for the week.',
          'Review your Food total every Sunday before planning the next week.'];
      default:
        return ['Your next milestone is a steady savings habit.',
          s.income ? 'Reach Super Saver by setting aside ' + money(Math.ceil(s.income / 5)) + ' at this income.'
            : 'Set a 20% savings target when your next income arrives.',
          'Record each income payment so you can track your savings rate.',
          'Review recurring bills and move any spare amount into savings on payday.'];
    }
  }

  function report(entries, ym) {
    const s = summary(entries, ym);
    const before = summary(entries, previousMonth(ym));
    const delta = s.spent - before.spent;
    const change = !delta ? 'No change' : (delta > 0 ? 'Up ' : 'Down ') + money(Math.abs(delta)) +
      (before.spent ? ' (' + pct(Math.abs(delta), before.spent) + ')' : '');
    const comparison = money(s.spent) + ' vs ' + money(before.spent) + ' · ' + change;
    if (!s.hasEntries) return { comparison, empty: true };

    const [tag, ...others] = tags(s);
    const [line, goal, ...tips] = coaching(tag, s);
    const share = (label, value, base, name) => label + ' ' + money(value) +
      (base ? ' · ' + pct(value, base) + ' of ' + money(base) + ' ' + name : ' · No ' + name + ' recorded');
    const facts = [
      share('Lent', s.given, s.income, 'income'),
      share('EMIs', s.emi, s.spent, 'spending'),
      share('Saved', s.saved, s.income, 'income'),
      share('Food', s.food, s.spent, 'spending'),
    ];
    return { tag, others, line, comparison, facts, goal, tips };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { report, summary, previousMonth };
  else root.SpendingTag = { report, previousMonth };
})(typeof self !== 'undefined' ? self : this);
