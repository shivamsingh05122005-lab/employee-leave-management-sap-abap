'use strict';
const escapeText = (value = '') =>
  String(value).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
function formatDate(date, options = { day: 'numeric', month: 'short', year: 'numeric' }) {
  return new Date(date).toLocaleDateString('en-GB', { timeZone: 'UTC', ...options });
}
const reportColumns = {
  id: 'Request ID',
  emp: 'Employee ID',
  name: 'Employee',
  department: 'Department',
  typeName: 'Leave type',
  start: 'Start date',
  end: 'End date',
  days: 'Days',
  approver: 'Approver',
  label: 'Status',
  reason: 'Reason',
  created: 'Submitted',
  updated: 'Updated',
  remarks: 'Remarks',
};
function joinData(data) {
  const index = (rows) => new Map(rows.map((r) => [r.id, r]));
  const employees = index(data.employees),
    types = index(data.types),
    managers = index(data.managers);
  return data.requests.map((r) => {
    const { name, department } = employees.get(r.emp);
    return {
      ...r,
      name,
      department,
      typeName: types.get(r.type).name,
      approver: managers.get(r.manager)?.name || 'Unassigned',
      label: statusText[r.status],
    };
  });
}
function matchesSearch(row, term) {
  return (
    !term ||
    Object.values(row).some((v) =>
      String(v).toLocaleLowerCase().includes(term.toLocaleLowerCase().trim()),
    )
  );
}
function selectRows(rows, f, key, direction) {
  const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
  return rows
    .filter(
      (r) =>
        ['emp', 'department', 'type', 'status', 'manager'].every((k) => !f[k] || r[k] === f[k]) &&
        (!f.start || r.end >= f.start) &&
        (!f.end || r.start <= f.end) &&
        (!f.month || r.created.startsWith(f.month)) &&
        matchesSearch(r, f.search),
    )
    .sort((a, b) => direction * (collator.compare(a[key], b[key]) || collator.compare(a.id, b.id)));
}
function csvCell(value) {
  const s = String(value);
  // Quote all cells and guard text that spreadsheets may interpret as formulas.
  return '"' + (/^[\s\u0000-\u001f]*[=+\-@]/.test(s) ? "'" : '') + s.replaceAll('"', '""') + '"';
}
function csvReport(rows) {
  return [Object.values(reportColumns), ...rows.map((r) => Object.keys(reportColumns).map((k) => r[k]))]
    .map((row) => row.map(csvCell).join(','))
    .join('\r\n');
}
function exportRows(rows) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(
    new Blob(['\ufeff', csvReport(rows)], { type: 'text/csv;charset=utf-8' }),
  );
  a.download = `leave-report-${today()}.csv`;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
function printRows(rows) {
  const fields = [
    'id',
    'name',
    'department',
    'typeName',
    'start',
    'end',
    'days',
    'approver',
    'label',
    'reason',
    'remarks',
  ];
  document.getElementById('print').innerHTML =
    `<h1>Leave report</h1><p>LeaveFlow · JavaScript simulation · ${formatDate(today())} · ${rows.length} requests</p>
 <table><thead><tr>${fields.map((k) => '<th>' + reportColumns[k] + '</th>').join('')}</tr></thead>
 <tbody>${rows.map((r) => '<tr>' + fields.map((k) => '<td>' + escapeText(r[k]) + '</td>').join('') + '</tr>').join('')}</tbody></table>`;
  window.print();
}
window.addEventListener('afterprint', () => document.getElementById('print').replaceChildren());
