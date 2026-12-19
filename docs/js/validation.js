'use strict';
function validDate(value) {
  return (
    /^\d{4}-\d\d-\d\d$/.test(value) &&
    !value.startsWith('0000') &&
    Number.isFinite(Date.parse(value)) &&
    iso(new Date(value)) === value
  );
}
const calendarDays = (from, to) =>
  validDate(from) && validDate(to) && to >= from
    ? Math.round((Date.parse(to) - Date.parse(from)) / DAY) + 1
    : 0;
const overlaps = (a, b, c, d) => a <= d && b >= c;
function requireThat(condition, message) {
  if (!condition) throw new Error(message);
}
function saveEmployee(data, row, original) {
  const current = data.employees.find((e) => e.id === original);
  requireThat(/^E\d{5}$/.test(row.id), 'Use E followed by five digits, for example E00126.');
  requireThat(
    original ? current && row.id === original : !data.employees.some((e) => e.id === row.id),
    'This employee ID is already in use or has changed.',
  );
  requireThat(
    row.name && row.designation && row.email && row.department && row.manager,
    'Complete all employee details.',
  );
  requireThat(
    data.managers.some((m) => m.id === row.manager && m.department === row.department),
    'Select the manager for this department.',
  );
  requireThat(validDate(row.joined) && row.joined <= today(), 'Enter a valid joining date up to today.');
  requireThat(
    !data.requests.some((r) => r.emp === row.id && r.start < row.joined),
    'The joining date must precede existing leave.',
  );
  if (current) Object.assign(current, row);
  else data.employees.push(row);
}
function saveType(data, row, original) {
  const current = data.types.find((t) => t.id === original);
  requireThat(
    /^[A-Z][A-Z0-9]{3}$/.test(row.id),
    'Use four uppercase letters or digits, starting with a letter.',
  );
  requireThat(
    original ? current && row.id === original : !data.types.some((t) => t.id === row.id),
    'This type ID is already in use or has changed.',
  );
  requireThat(row.name && row.description, 'Enter a name and description.');
  requireThat(
    !data.types.some((t) => t.id !== original && t.name.toLowerCase() === row.name.toLowerCase()),
    'This name is already in use.',
  );
  row.max = Number(row.max);
  requireThat(
    Number.isInteger(row.max) && row.max > 0 && row.max <= 2147483647,
    'Enter a positive whole number within the INT4 range.',
  );
  if (current) Object.assign(current, row);
  else data.types.push(row);
}
function removeMaster(data, table, id) {
  const ref = table === 'employees' ? 'emp' : 'type';
  requireThat(
    !data.requests.some((r) => r[ref] === id),
    'This record is linked to leave requests and cannot be deleted.',
  );
  data[table] = data[table].filter((item) => item.id !== id);
}
function applyLeave(data, row) {
  const emp = data.employees.find((e) => e.id === row.emp);
  const type = data.types.find((t) => t.id === row.type);
  requireThat(emp, 'Choose a valid employee.');
  requireThat(type, 'Choose a leave type.');
  requireThat(row.reason.trim() && row.reason.length <= 255, 'Enter a reason of up to 255 characters.');
  const days = calendarDays(row.start, row.end);
  requireThat(days, 'Enter valid dates with the end on or after the start.');
  requireThat(row.start >= emp.joined, 'Leave cannot start before the employee joined.');
  requireThat(days <= type.max, `This leave type allows up to ${type.max} calendar days per request.`);
  requireThat(
    !data.requests.some(
      (r) => r.emp === emp.id && r.status !== 'R' && overlaps(r.start, r.end, row.start, row.end),
    ),
    'These dates overlap a pending or approved request.',
  );
  const id = 'LR' + String(++data.sequence).padStart(8, '0');
  requireThat(id.length === 10 && !data.requests.some((r) => r.id === id), 'Request ID unavailable.');
  data.requests.push({
    ...row,
    id,
    days,
    manager: emp.manager,
    status: 'P',
    created: today(),
    updated: today(),
    remarks: '',
  });
  return id;
}
function decide(data, id, status, remarks, manager) {
  const r = data.requests.find((r) => r.id === id);
  requireThat(r?.status === 'P', 'This request is no longer pending.');
  requireThat(r.manager === manager, 'Choose the assigned manager.');
  requireThat(['A', 'R'].includes(status), 'Choose a valid decision.');
  requireThat(remarks.length <= 255, 'Remarks cannot exceed 255 characters.');
  Object.assign(r, { status, remarks, updated: today() });
}
