// Run the browser's pure functions in a clean JavaScript context. No npm dependencies.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const code = ['data', 'validation', 'reports']
  .map((name) => fs.readFileSync(path.join(__dirname, '../docs/js', name + '.js'), 'utf8'))
  .join('\n');
const api = vm.runInNewContext(
  code + '\n;({calendarDays,validDate,seedData,applyLeave,decide,selectRows,joinData,csvReport})',
  { window: { addEventListener() {} } },
);
assert.equal(api.calendarDays('2024-02-28', '2024-03-01'), 3);
assert.equal(api.calendarDays('2026-12-31', '2027-01-01'), 2);
assert.equal(api.calendarDays('2026-12-31', '2026-12-31'), 1);
assert.equal(api.calendarDays('2026-12-31', '2026-11-01'), 0);
for (const date of ['', '2023-02-29', '0000-01-01', '2025-04-31'])
  assert.equal(api.validDate(date), false);
for (const now of ['2024-02-29', '2026-01-01', '2026-02-28', '2026-03-01', '2026-12-31']) {
  const sample = api.seedData(now);
  const rows = api.joinData(sample);
  assert.equal(rows.length, 89);
  assert.equal(new Set(rows.map((r) => r.id)).size, 89);
  assert.equal(rows.filter((r) => r.status === 'A' && r.start <= now && r.end >= now).length, 3);
  for (const r of rows) {
    assert.equal(r.days, api.calendarDays(r.start, r.end));
    assert.ok(r.created <= now && r.created <= r.start);
    assert.ok(r.approver && r.typeName && r.name);
    if (r.status !== 'R')
      assert.equal(
        rows.filter((o) => o.emp === r.emp && o.status !== 'R' && r.end >= o.start && o.end >= r.start)
          .length,
        1,
      );
  }
}
console.log('PASS calendar arithmetic and five month-end, leap-day or year-boundary fixtures');
const db = api.seedData('2026-01-01');
const row = {
  emp: 'E00101',
  type: 'CASL',
  reason: 'Family event',
  start: '2026-04-30',
  end: '2026-05-02',
};
for (const patch of [
  { emp: 'E99999' },
  { type: 'ZZZZ' },
  { reason: '   ' },
  { reason: 'x'.repeat(256) },
  { start: '2026-02-29' },
  { end: '2026-05-08' },
  { start: '2000-01-01', end: '2000-01-02' },
])
  assert.throws(() => api.applyLeave(db, { ...row, ...patch }));
assert.equal(db.requests.length, 89);
const id = api.applyLeave(db, row);
const edge = { ...row, start: '2026-05-02', end: '2026-05-04' };
assert.throws(() => api.applyLeave(db, edge), /overlap/);
assert.throws(() => api.decide(db, id, 'A', '', 'M00002'), /assigned/);
api.decide(db, id, 'A', 'OK', 'M00001');
assert.throws(() => api.applyLeave(db, edge), /overlap/);
assert.throws(() => api.decide(db, id, 'R', '', 'M00001'), /no longer/);
const next = api.applyLeave(db, { ...edge, start: '2026-05-03' });
api.decide(db, next, 'R', 'Change dates', 'M00001');
api.applyLeave(db, { ...edge, start: '2026-05-03' });
const selected = api.selectRows(
  api.joinData(db),
  { emp: row.emp, start: '2026-05-01', end: '2026-05-01' },
  'start',
  1,
);
assert.equal(selected.length, 1);
assert.equal(selected[0].id, id);
console.log(
  'PASS missing masters, reason length, joining date, max days, interval boundaries, manager ownership, finality and cross-month report',
);
