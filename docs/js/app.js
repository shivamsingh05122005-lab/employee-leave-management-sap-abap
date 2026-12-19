'use strict';
const $ = (selector) => document.querySelector(selector);
const esc = escapeText;
const icon = (name, size = 18) =>
  `<svg class="icon" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24">${icons[name]}</svg>`;
const pages = {
  dashboard: ['Dashboard', 'layout-dashboard'],
  employees: ['Employees', 'users'],
  apply: ['Apply Leave', 'calendar-plus'],
  requests: ['Leave Requests', 'clipboard-list'],
  approvals: ['Manager Approvals', 'list-checks'],
  reports: ['Leave Reports', 'chart-no-axes-combined'],
  types: ['Leave Types', 'tags'],
  architecture: ['Project Architecture', 'network'],
};
const app = $('#content'),
  dialog = $('#modal');
const palette = ['#3267ed', '#13b6a1', '#8961ed', '#f7ac38', '#e46f94', '#47a0d7', '#6366a0'];
const typeColor = (id) => palette[db.types.findIndex((t) => t.id === id) % palette.length];
const badge = (r) => `<span class="pill ${r.status}">${r.label}</span>`;
const dot = (id) => `<i class="dot" style="background:${typeColor(id)}"></i>`;
const opt = (val, label, selected) =>
  `<option value="${esc(val)}" ${val === selected ? 'selected' : ''}>${esc(label)}</option>`;
const options = (list, selected, showId = false) =>
  list
    .map((v) =>
      typeof v === 'string'
        ? opt(v, v, selected)
        : opt(v.id, v.name + (showId ? ' · ' + v.id : ''), selected),
    )
    .join('');
const primary = (to, title, ico = 'plus') =>
  `<a href="#${to}" class="btn primary">${icon(ico)}${title}</a>`;
const action = (id, label, ico, cls = 'btn', arg = '') =>
  `<button type="button" data-action="${id}" data-id="${esc(arg)}" class="${cls}" aria-label="${esc(label)}">${ico ? icon(ico) : ''}${cls.includes('square') ? '' : esc(label)}</button>`;
const empty = (msg) =>
  `<div class="empty">${icon('inbox', 32)}<strong>${msg}</strong><span>Try changing your filters or adding a record.</span></div>`;
const avatar = (e) =>
  `<span class="avatar v${Number(e.id.slice(-2)) % 6}">${esc(
    e.name
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase(),
  )}</span>`;
function person(e, sub = '') {
  return `<div class="person">${avatar(e)}<div><strong>${esc(e.name)}</strong>${sub ? '<small>' + esc(sub) + '</small>' : ''}</div></div>`;
}
const dateInput = (name, label, value = '', required = false) =>
  `<label>${label}<input type="date" name="${name}" min="0001-01-01" max="9999-12-31" value="${esc(value)}" ${required ? 'required' : ''}></label>`;
const field = (name, label, value, length, extra = '') =>
  `<label>${label}<input required name="${name}" value="${esc(value)}" maxlength="${length}" ${extra}></label>`;
const heading = (sub, buttons = '', title = pages[page][0]) =>
  `<div class="heading"><div><h1>${title}</h1><p>${sub}</p></div><div class="actions">${buttons}</div></div>`;
const formError = '<div class="error wide" role="alert" hidden></div>';
const dataFrom = (form) => Object.fromEntries(Array.from(new FormData(form), ([k, v]) => [k, v.trim()]));
const find = (table, id) => db[table].find((x) => x.id === id);
const managerName = (id) => find('managers', id)?.name || 'Unassigned';
const allowApproval = () => role !== 'Employee';
const isHR = () => role === 'HR';
const getPage = () =>
  Object.hasOwn(pages, location.hash.slice(1)) ? location.hash.slice(1) : 'dashboard';
let page = getPage(),
  role = 'HR',
  db,
  filters = {},
  sortKey = 'created',
  direction = -1,
  pageNo = 1,
  historyTab = false,
  months = 6,
  toastTimer;
let pendingFilters = null;
function toast(text, error = false) {
  clearTimeout(toastTimer);
  const box = $('#notice');
  box.className = error ? 'bad' : '';
  box.innerHTML = icon(error ? 'circle-alert' : 'circle-check') + esc(text);
  toastTimer = setTimeout(() => box.replaceChildren(), 3800);
}
function openDialog(title, body) {
  dialog.innerHTML = `<div class="panel-head"><h2 id="modal-title">${esc(title)}</h2>${action('close', 'Close dialog', 'x', 'square')}</div><div class="dialog-inner">${body}</div>`;
  if (!dialog.open) dialog.showModal();
  dialog.querySelector('input:not([readonly]),textarea,select')?.focus();
}
function showError(form, error) {
  const box = form?.querySelector('.error');
  if (!box) return toast(error.message, true);
  box.hidden = false;
  box.textContent = error.message;
  box.scrollIntoView({ block: 'nearest' });
}
// Re-read before mutation and commit a complete snapshot only after validation succeeds.
async function transact(fn, message, form, go) {
  const operation = () => {
    const draft = readData();
    const result = fn(draft);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    db = draft;
    return result;
  };
  try {
    if (form?.querySelector('.error')) form.querySelector('.error').hidden = true;
    const result = navigator.locks ? await navigator.locks.request(STORAGE_KEY, operation) : operation();
    dialog.close();
    if (go) navigate(go);
    else render();
    toast(typeof message === 'function' ? message(result) : message);
  } catch (e) {
    showError(form, e);
  }
}
function navigate(to, initial = {}) {
  pendingFilters = initial;
  if (location.hash === '#' + to) onRoute();
  else location.hash = to;
}
function onRoute() {
  if (location.hash === '#content') {
    app.focus();
    return;
  }
  page = getPage();
  filters = pendingFilters || {};
  pendingFilters = null;
  sortKey = 'created';
  direction = -1;
  pageNo = 1;
  historyTab = false;
  dialog.close();
  menu(false);
  render();
  window.scrollTo(0, 0);
  app.focus({ preventScroll: true });
}
function menu(open) {
  document.body.classList.toggle('open', open);
  $('#backdrop').hidden = !open;
  $('#toggle')?.setAttribute(
    'aria-expanded',
    String(open || (innerWidth > 960 && !document.body.classList.contains('collapsed'))),
  );
  if (open) $('#sidebar a[aria-current]')?.focus({ preventScroll: true });
}
function chromeLayout() {
  const link = (k) =>
    `<a href="#${k}" ${page === k ? 'aria-current="page"' : ''}>${icon(pages[k][1], 19)}${k === 'approvals' ? 'Approvals' : pages[k][0]}${k === 'approvals' ? '<span class="count">' + db.requests.filter((r) => r.status === 'P').length + '</span>' : ''}</a>`;
  $('#sidebar').innerHTML =
    `<a class="brand" href="#dashboard"><img src="./assets/mark.svg" width="36" height="36" alt="">LeaveFlow</a>
 <nav aria-label="Main"><h3>Workspace</h3>${['dashboard', 'employees', 'apply', 'requests', 'approvals'].map(link).join('')}
 <h3>Management</h3>${link('reports')}${link('types')}
 <h3>Project</h3>${link('architecture')}</nav>
 <div class="side-end">${action('reset', 'Reset demo data', 'rotate-ccw', 'reset')}
 <div class="author">${person({ id: '00', name: 'Shivam Singh' }, 'SAP ABAP Developer')}</div></div>`;
  $('#topbar').innerHTML =
    `<div class="crumb"><button id="toggle" class="square" aria-controls="sidebar" aria-expanded="${innerWidth > 960 ? !document.body.classList.contains('collapsed') : document.body.classList.contains('open')}" aria-label="Toggle navigation">${icon('panel-left', 20)}</button><span>Workspace</span>${icon('chevron-right', 15)}<strong>${pages[page][0]}</strong></div>
 <div class="tools"><button class="sim" data-action="about">${icon('flask-conical', 16)}<span>SAP ABAP <span class="long">Simulation</span><span class="short">Demo</span></span></button>
 <label class="role"><span>Demo role</span><span class="role-select">${icon('user-round', 16)}<select id="role" aria-label="Demo role" title="Simulated role only. No authentication or security.">${options(['HR', 'Manager', 'Employee'], role)}</select>${icon('chevron-down', 15)}</span></label></div>`;
  document.title = pages[page][0] + ' · LeaveFlow';
}
function render() {
  chromeLayout();
  app.innerHTML = {
    dashboard,
    employees,
    apply: application,
    requests: listPage,
    approvals: listPage,
    reports: listPage,
    types,
    architecture,
  }[page]();
  if ($('#results')) refreshList();
  if (page === 'dashboard') drawTrend();
}
function dashboard() {
  const rows = joinData(db),
    n = rows.length;
  const onLeave = new Set(
    rows.filter((r) => r.status === 'A' && r.start <= today() && today() <= r.end).map((r) => r.emp),
  );
  const metrics = [
    ['Total employees', db.employees.length, 'users', 'blue', 'employees'],
    ['Total requests', n, 'files', 'violet', 'requests'],
    ['Pending', rows.filter((r) => r.status === 'P').length, 'clock-3', 'amber', 'P'],
    ['Approved', rows.filter((r) => r.status === 'A').length, 'circle-check', 'green', 'A'],
    ['Rejected', rows.filter((r) => r.status === 'R').length, 'circle-x', 'red', 'R'],
    ['On leave today', onLeave.size, 'calendar-days', 'cyan', 'today'],
  ];
  const cards = metrics
    .map(
      ([label, value, ico, color, target]) =>
        `<button class="card metric" data-action="metric" data-id="${target}"><span class="tile ${color}">${icon(ico, 20)}</span><b>${value}</b><span>${label}</span></button>`,
    )
    .join('');
  return (
    heading(
      `${icon('calendar-days', 15)} ${formatDate(today(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}`,
      primary('apply', 'Apply Leave'),
    ) +
    `<section aria-label="Leave statistics" class="metrics">${cards}</section>
 <section class="charts">
 <article class="card"><div class="panel-head"><h2>Monthly leave trends</h2><select id="months" aria-label="Trend period">${[3, 6, 12].map((m) => opt(m, 'Last ' + m + ' months', months)).join('')}</select></div>
 <div id="trend" aria-label="Requests by submission month"></div></article>
 <article class="card"><div class="panel-head"><h2>Leave type distribution</h2><span class="muted">All time</span></div>${distribution(rows)}</article>
 </section>
 <article class="card recent"><div class="panel-head"><h2>Recent leave requests</h2><a href="#requests" class="link">View all ${icon('arrow-right', 16)}</a></div>
 ${requestsTable(selectRows(rows, {}, 'created', -1).slice(0, 5), true)}</article>`
  );
}
function distribution(rows) {
  let offset = 0;
  const n = rows.length;
  const groups = db.types.map((t) => {
    const value = rows.filter((r) => r.type === t.id).length;
    const percent = n ? (100 * value) / n : 0;
    const start = offset;
    offset += percent;
    return { ...t, value, percent, start };
  });
  const arcs = groups
    .filter((t) => t.value)
    .map(
      (t) =>
        `<circle cx="60" cy="60" r="49" pathLength="100" fill="none" stroke="${typeColor(t.id)}" stroke-width="17" stroke-dasharray="${Math.max(t.percent * 0.85, t.percent - 0.56)} 100" stroke-dashoffset="-${t.start}" transform="rotate(-90 60 60)" data-action="type-report" data-id="${esc(t.id)}"><title>${esc(t.name)} · ${t.value}</title></circle>`,
    )
    .join('');
  return `<div class="breakdown"><div class="donut"><svg viewBox="0 0 120 120" aria-hidden="true">${arcs}</svg><div><b>${n}</b>Requests</div></div><div class="legend">${groups.map((t) => `<button data-action="type-report" data-id="${esc(t.id)}">${dot(t.id)}<span>${esc(t.name)}</span><b>${t.value}</b><small>${Math.round(t.percent)}%</small></button>`).join('')}</div></div>`;
}
function drawTrend() {
  const chart = $('#trend');
  if (!chart) return;
  const w = Math.max(200, chart.clientWidth - 56),
    h = 164,
    now = today();
  const series = Array.from({ length: months }, (_, i) => {
    const month = monthStart(now, i + 1 - months).slice(0, 7);
    return { month, n: db.requests.filter((r) => r.created.startsWith(month)).length };
  });
  const step = Math.max(1, Math.ceil(Math.max(...series.map((p) => p.n)) / 5));
  const points = series.map(({ month, n }, i) => ({
    x: (i * w) / (months - 1),
    y: h * (1 - n / (step * 5)),
    month,
    n,
  }));
  let path = 'M0 ' + points[0].y;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i],
      d = (b.x - a.x) * 0.42;
    path += ` C${a.x + d} ${a.y} ${b.x - d} ${b.y} ${b.x} ${b.y}`;
  }
  chart.innerHTML = `<svg width="100%" height="202" aria-hidden="true"><defs><linearGradient id="shade" x2="0" y2="1"><stop stop-color="#3f7aff" stop-opacity=".23"/><stop offset="1" stop-color="#3f7aff" stop-opacity=".015"/></linearGradient></defs><g transform="translate(32 11)">
 ${[0, 1, 2, 3, 4, 5].map((i) => `<text x="-13" y="${(i * h) / 5 + 4}" text-anchor="end">${(5 - i) * step}</text><path d="M0 ${(i * h) / 5} h${w}" stroke="#e1e7f1" stroke-dasharray="4 4"/>`).join('')}
 <path d="${path} V${h} H0 Z" fill="url(#shade)"/><path d="${path}" fill="none" stroke="#306df2" stroke-width="3"/>
 ${points.map((p) => `<text x="${p.x}" y="${h + 23}" text-anchor="middle">${formatDate(p.month + '-01', { month: w / (months - 1) < 30 ? 'narrow' : 'short' })}</text>`).join('')}</g></svg>
 ${points.map((p) => `<button class="point" data-action="month" data-id="${p.month}" style="top:${p.y + 11}px;left:${p.x + 32}px" aria-label="${p.month}, ${p.n} requests"><span>${formatDate(p.month + '-01', { month: 'short', year: 'numeric' })} · ${p.n}</span></button>`).join('')}`;
}

function requestsTable(rows, recent = false) {
  if (!rows.length) return empty('No matching requests');
  const columns = {
    name: 'Employee',
    department: 'Department',
    typeName: 'Leave type',
    start: 'Leave dates',
    days: 'Days',
    label: 'Status',
  };
  if (page === 'reports') Object.assign(columns, { approver: 'Approver', created: 'Submitted' });
  if (page === 'approvals') Object.assign(columns, { approver: 'Approver', updated: 'Updated' });
  const headers = Object.entries(columns)
    .map(([k, title]) =>
      recent
        ? `<th>${title}</th>`
        : `<th aria-sort="${sortKey === k ? (direction === 1 ? 'ascending' : 'descending') : 'none'}"><button data-action="sort" data-id="${k}">${title}${icon(sortKey === k ? (direction === 1 ? 'arrow-up' : 'arrow-down') : 'arrow-up-down', 13)}</button></th>`,
    )
    .join('');
  return `<div class="table-wrap"><table><thead><tr>${headers}<th aria-label="Details"></th></tr></thead><tbody>${rows
    .map((r) => {
      const sameYear = r.start.slice(0, 4) === r.end.slice(0, 4);
      const range =
        (r.start === r.end
          ? ''
          : formatDate(r.start, sameYear ? { month: 'short', day: 'numeric' } : undefined) + ' – ') +
        formatDate(r.end);
      const cells = {
        name: person({ id: r.emp, name: r.name }, recent ? '' : r.id),
        department: esc(r.department),
        typeName: dot(r.type) + esc(r.typeName),
        start: range,
        days: r.days,
        label: badge(r),
        approver: esc(r.approver),
        created: formatDate(r.created),
        updated: formatDate(r.updated),
      };
      return `<tr data-action="detail" data-id="${r.id}">${Object.keys(columns)
        .map((k) => '<td>' + cells[k] + '</td>')
        .join(
          '',
        )}<td>${page === 'approvals' && r.status === 'P' && allowApproval() ? action('detail', 'Review', '', 'btn small', r.id) : action('detail', 'Open ' + r.id, 'chevron-right', 'square', r.id)}</td></tr>`;
    })
    .join('')}</tbody></table></div>`;
}
const searchBar = (hint) =>
  `<label class="search">${icon('search', 17)}<input aria-label="Search" type="search" name="search" placeholder="${hint}" value="${esc(filters.search)}"></label>`;
const filterSelect = (key, label, items, all, withId = false) =>
  `<label>${label}<select aria-label="${label || all}" name="${key}">${opt('', all, filters[key])}${options(items, filters[key], withId)}</select></label>`;
function listPage() {
  const report = page === 'reports',
    review = page === 'approvals';
  const controls = report
    ? action('print', 'Print', 'printer') + action('csv', 'Export CSV', 'download', 'btn primary')
    : review
      ? ''
      : primary('apply', 'Apply Leave');
  const intro = report
    ? 'Filter, review and export employee leave records.'
    : review
      ? 'Review pending leave and track previous decisions.'
      : 'Browse employee requests and check their status.';
  return (
    heading(intro, controls) +
    (review && !allowApproval()
      ? '<p class="hint">Employee mode is read-only here. Select Manager or HR under Demo role to review requests.</p>'
      : '') +
    `<section class="card"><form id="filters">
 ${
   report
     ? `<div class="filters">
 ${filterSelect('emp', 'Employee', db.employees, 'All employees', true)}
 ${filterSelect('department', 'Department', db.departments, 'All departments')}
 ${filterSelect('type', 'Leave type', db.types, 'All leave types')}
 ${dateInput('start', 'From', filters.start)}${dateInput('end', 'To', filters.end)}
 <label>Status<select name="status"><option value="">All statuses</option>${Object.entries(statusText)
   .map(([k, v]) => opt(k, v, filters.status))
   .join('')}</select></label></div>`
     : ''
 }
 <div class="bar">${review ? `<div class="tabs">${action('pending', 'Pending', '', !historyTab ? 'active' : '')}${action('history', 'Approval history', '', historyTab ? 'active' : '')}</div>` : ''}
 ${searchBar('Search requests…')}
 ${
   review
     ? filterSelect('manager', '', db.managers, 'All managers')
     : !report
       ? `<label><select name="status" aria-label="Status"><option value="">All statuses</option>${Object.entries(
           statusText,
         )
           .map(([k, v]) => opt(k, v, filters.status))
           .join('')}</select></label>`
       : ''
 }
 ${filters.month ? `<input type="hidden" name="month" value="${esc(filters.month)}"><span class="hint">Submitted ${esc(filters.month)}</span>` : ''}
 ${action('clear', 'Clear filters', 'rotate-ccw', 'link')}</div>${formError}</form>
 <div id="results"></div></section>`
  );
}
function employees() {
  return (
    heading(
      'Manage employee profiles and assigned managers.',
      isHR() ? action('employee', 'Add employee', 'plus', 'btn primary') : '',
      'Employee Management',
    ) +
    `<section class="card"><form id="filters" class="bar">${searchBar('Search employees…')}${filterSelect('department', '', db.departments, 'All departments')}${action('clear', 'Clear filters', 'rotate-ccw', 'link')}</form><div id="results"></div></section>`
  );
}
function employeeTable(rows) {
  if (!rows.length) return empty('No matching employees');
  return `<div class="table-wrap"><table><thead><tr><th>Employee</th><th>Department</th><th>Designation</th><th>Manager</th><th>Joined</th><th>Actions</th></tr></thead><tbody>${rows.map((e) => `<tr data-action="profile" data-id="${esc(e.id)}"><td>${person(e, e.id)}</td><td>${esc(e.department)}</td><td>${esc(e.designation)}</td><td>${esc(managerName(e.manager))}</td><td>${formatDate(e.joined)}</td><td>${action('profile', 'View ' + e.id, 'eye', 'square', e.id)}${isHR() ? action('employee', 'Edit ' + e.id, 'pencil', 'square', e.id) + action('deleteEmployee', 'Delete ' + e.id, 'trash-2', 'square danger', e.id) : ''}</td></tr>`).join('')}</tbody></table></div>`;
}
function filtered() {
  if (page === 'employees')
    return db.employees.filter(
      (e) =>
        (!filters.department || filters.department === e.department) && matchesSearch(e, filters.search),
    );
  const rows = joinData(db).filter(
    (r) => page !== 'approvals' || (historyTab ? r.status !== 'P' : r.status === 'P'),
  );
  return selectRows(rows, filters, sortKey, direction);
}
function refreshList() {
  const bad =
    !!$('#filters input:invalid') ||
    (filters.start && !validDate(filters.start)) ||
    (filters.end && !validDate(filters.end)) ||
    (filters.start && filters.end && filters.end < filters.start);
  if (page === 'reports') {
    const error = $('#filters .error');
    error.hidden = !bad;
    error.textContent = bad ? 'Enter valid dates with To on or after From.' : '';
  }
  const rows = bad ? [] : filtered(),
    size = 10;
  if (page === 'reports')
    for (const btn of document.querySelectorAll('[data-action="print"],[data-action="csv"]'))
      btn.disabled = !rows.length;
  const last = Math.max(1, Math.ceil(rows.length / size));
  pageNo = Math.max(1, Math.min(pageNo, last));
  const start = (pageNo - 1) * size,
    items = rows.slice(start, start + size);
  $('#results').innerHTML =
    (page === 'employees' ? employeeTable(items) : requestsTable(items)) +
    (rows.length
      ? `<div class="pager"><span>Showing ${start + 1}–${start + items.length} of ${rows.length}</span><div>${action('prev', 'Previous page', 'chevron-left', 'square')} Page ${pageNo} of ${last} ${action('next', 'Next page', 'chevron-right', 'square')}</div></div>`
      : '');
  if (rows.length) {
    $('[data-action="prev"]').disabled = pageNo === 1;
    $('[data-action="next"]').disabled = pageNo === last;
  }
}
function types() {
  return (
    heading(
      'Set the maximum calendar days for each new request.',
      isHR() ? action('type', 'Add leave type', 'plus', 'btn primary') : '',
      'Leave Type Management',
    ) +
    `<section class="card"><div class="table-wrap"><table><thead><tr><th>Leave type</th><th>Code</th><th>Description</th><th>Max days</th><th>Requests</th>${isHR() ? '<th>Actions</th>' : ''}</tr></thead><tbody>${db.types.map((t) => `<tr><td>${dot(t.id)}<strong>${esc(t.name)}</strong></td><td>${esc(t.id)}</td><td class="wrap">${esc(t.description)}</td><td>${t.max}</td><td>${db.requests.filter((r) => r.type === t.id).length}</td>${isHR() ? `<td>${action('type', 'Edit ' + t.id, 'pencil', 'square', t.id)}${action('deleteType', 'Delete ' + t.id, 'trash-2', 'square danger', t.id)}</td>` : ''}</tr>`).join('')}</tbody></table></div></section>`
  );
}
const footer = (label) =>
  `${formError}<div class="form-actions wide">${action('close', 'Cancel', '', 'btn')}<button class="btn primary">${label}</button></div>`;
function employeeDialog(id) {
  const e = find('employees', id) || {};
  openDialog(
    id ? 'Edit employee' : 'Add employee',
    `<form id="employeeForm" class="grid" data-id="${esc(id)}">
 ${field('id', 'Employee ID', e.id, 6, id ? 'readonly' : 'placeholder="E00126"')}
 ${field('name', 'Full name', e.name, 50)}
 ${field('email', 'Work email', e.email, 100, 'type="email"')}
 ${field('designation', 'Designation', e.designation, 30)}
 <label>Department<select name="department" required><option value="">Choose department</option>${options(db.departments, e.department)}</select></label>
 <label>Manager<select required name="manager">${
   e.manager
     ? options(
         db.managers.filter((m) => m.id === e.manager),
         e.manager,
       )
     : '<option value="">Choose department first</option>'
 }</select></label>
 ${dateInput('joined', 'Joining date', e.joined, true)}
 ${footer('Save employee')}</form>`,
  );
}
function typeDialog(id) {
  const t = find('types', id) || {};
  openDialog(
    id ? 'Edit leave type' : 'Add leave type',
    `<form id="typeForm" data-id="${esc(id)}" class="grid">
 ${field('id', 'Type ID', t.id, 4, id ? 'readonly' : 'placeholder="COMP"')}${field('name', 'Name', t.name, 30)}
 <label class="wide">Description<textarea required name="description" maxlength="80">${esc(t.description)}</textarea></label>
 ${field('max', 'Maximum days per request', t.max, 10, 'type="number" min="1" max="2147483647"')}
 ${footer('Save leave type')}</form>`,
  );
}
const details = (pairs) =>
  `<dl class="grid">${pairs.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
function profile(id) {
  const e = find('employees', id);
  openDialog(
    'Employee details',
    person(e, e.id) +
      details([
        ['Department', e.department],
        ['Designation', e.designation],
        ['Email', e.email],
        ['Joined', formatDate(e.joined)],
        ['Manager', managerName(e.manager)],
        ['Manager email', find('managers', e.manager).email],
      ]) +
      `<div class="form-actions">${action('employee-report', 'View requests', 'files', 'btn', id)}${isHR() ? action('employee', 'Edit employee', 'pencil', 'btn primary', id) : ''}</div>`,
  );
}
function requestDetails(id) {
  const r = joinData(db).find((x) => x.id === id);
  if (!r) return toast('Request unavailable.', true);
  const review = allowApproval() && r.status === 'P';
  openDialog(
    'Request ' + r.id,
    `<div class="split">${person({ id: r.emp, name: r.name }, r.emp + ' · ' + r.department)}${badge(r)}</div>
 ${details([
   ['Leave type', r.typeName],
   ['Duration', r.days + ' calendar day' + (r.days === 1 ? '' : 's')],
   ['From', formatDate(r.start)],
   ['To', formatDate(r.end)],
   ['Submitted', formatDate(r.created)],
   ['Assigned manager', r.approver],
   ['Reason', r.reason],
   ['Last updated', formatDate(r.updated)],
 ])}
 ${
   review
     ? `<form id="decision" data-id="${id}" data-manager="${r.manager}">
 <label>Manager remarks (optional)<textarea name="remarks" maxlength="255" placeholder="Add a note for the employee"></textarea></label>
 <p class="hint">Simulating a decision by ${esc(r.approver)}. Decisions are final.</p>${formError}
 <div class="form-actions"><button class="btn reject" value="R">${icon('x')}Reject</button><button class="btn approve" value="A">${icon('check')}Approve</button></div></form>`
     : details([['Manager remarks', r.remarks || '—']])
 }`,
  );
}
function application() {
  return (
    heading('Submit a leave request for manager review.') +
    `<div class="apply-layout">
 <form class="card grid pad" id="apply"><label class="wide">Employee<select required name="emp"><option value="">Select employee</option>${options(db.employees, role === 'Employee' ? 'E00101' : '', true)}</select></label>
 <label class="wide">Leave type<select name="type" required><option value="">Select leave type</option>${options(db.types)}</select></label>
 ${dateInput('start', 'Start date', '', true)}${dateInput('end', 'End date', '', true)}
 <label class="wide">Reason<textarea name="reason" required maxlength="255" placeholder="Enter a reason for your leave"></textarea></label>
 ${formError}<div class="form-actions wide"><a class="btn" href="#dashboard">Cancel</a><button class="btn primary">${icon('send', 16)}Submit request</button></div></form>
 <article class="card pad"><h2>Request summary</h2><div id="summary" aria-live="polite">${summary({ emp: role === 'Employee' ? 'E00101' : '' })}</div><p class="hint">Both dates count, including weekends and holidays. Pending and approved requests block overlapping dates.</p></article></div>`
  );
}
function summary(row) {
  const e = find('employees', row.emp),
    t = find('types', row.type),
    days = calendarDays(row.start, row.end);
  return (
    details([
      ['Duration', days ? days + ' calendar day' + (days === 1 ? '' : 's') : '—'],
      ['Maximum', t ? t.max + ' days' : '—'],
      ['Department', e?.department || '—'],
      ['Manager', e ? managerName(e.manager) : '—'],
    ]) +
    (row.start && row.end && (!days || days > t?.max)
      ? '<p class="error">Check the date range and maximum duration.</p>'
      : '')
  );
}

const disclaimer =
  'This interactive SAP ABAP project simulation runs JavaScript in your browser. It stores fictional records locally and never executes ABAP. Demo roles change controls only. They provide no authentication or security.';
function architecture() {
  const entries = [
    [
      'monitor',
      'Browser demonstration',
      'HTML, CSS and JavaScript',
      'The eight views read and update a single LocalStorage snapshot. Reset rebuilds the sample data relative to today. No network service is involved.',
    ],
    [
      'panels-top-left',
      'SAP GUI reports',
      'ZAPPLY_LEAVE · ZAPPROVE_LEAVE · ZEMPLOYEE_LEAVE_REPORT',
      'Selection screens collect requests, manager decisions and report filters. The reporting program displays a sortable SALV table.',
    ],
    [
      'workflow',
      'ABAP business logic',
      'ZCL_LEAVE_MANAGER',
      'The class checks employee and date rules, reserves request numbers and serializes submissions. A manager can change a pending request only once.',
    ],
    [
      'database',
      'Data Dictionary',
      'ZEMPLOYEE · ZAPPROVER · ZLEAVE_TYPE · ZLEAVE_REQ',
      'The request stores the assigned manager at submission. ZV_LEAVE joins all four client-dependent tables for reporting. Create and activate the DDIC objects in SAP before installing the class.',
    ],
  ];
  return (
    heading('Employee Leave Management System · Shivam Singh') +
    `<div class="hint intro">${disclaimer}</div><section class="architecture">${entries.map(([ico, title, sub, text]) => `<article class="card pad"><span class="tile blue">${icon(ico, 22)}</span><h2>${title}</h2><code>${sub}</code><p>${text}</p></article>`).join('')}</section>`
  );
}
function ask(kind, id, title, text, confirm) {
  openDialog(
    title,
    `<form id="confirm" data-kind="${kind}" data-id="${esc(id)}"><p>${esc(text)}</p>${formError}<div class="form-actions">${action('close', 'Cancel', '', 'btn')}<button class="btn reject">${confirm}</button></div></form>`,
  );
}
function handleAction(name, id) {
  switch (name) {
    case 'close':
      dialog.close();
      break;
    case 'about':
      openDialog(
        'SAP ABAP simulation',
        `<p>${disclaimer}</p><p>Use Employee to apply, Manager to review requests, and HR to manage the employee directory and leave types. HR can also review requests.</p><a class="link" href="#architecture">Project Architecture ${icon('arrow-right')}</a>`,
      );
      break;
    case 'reset':
      ask(
        'reset',
        '',
        'Reset demo data?',
        'This will replace all local changes with a fresh set of fictional records. This cannot be undone.',
        'Reset data',
      );
      break;
    case 'metric':
      if (id === 'today') navigate('reports', { start: today(), end: today(), status: 'A' });
      else if (statusText[id]) navigate('requests', { status: id });
      else navigate(id);
      break;
    case 'month':
      navigate('reports', { month: id });
      break;
    case 'type-report':
      navigate('reports', { type: id });
      break;
    case 'employee-report':
      navigate('reports', { emp: id });
      break;
    case 'detail':
      requestDetails(id);
      break;
    case 'profile':
      profile(id);
      break;
    case 'employee':
      if (isHR()) employeeDialog(id);
      break;
    case 'type':
      if (isHR()) typeDialog(id);
      break;
    case 'deleteType':
    case 'deleteEmployee': {
      const table = name === 'deleteType' ? 'types' : 'employees';
      if (isHR())
        ask(
          table,
          id,
          'Delete record?',
          `Delete ${find(table, id).name} (${id})? Records linked to requests are protected.`,
          'Delete',
        );
      break;
    }
    case 'sort':
      direction = sortKey === id ? -direction : 1;
      sortKey = id;
      pageNo = 1;
      refreshList();
      break;
    case 'clear':
      filters = {};
      pageNo = 1;
      render();
      break;
    case 'next':
      pageNo++;
      refreshList();
      break;
    case 'prev':
      pageNo--;
      refreshList();
      break;
    case 'pending':
    case 'history':
      historyTab = name === 'history';
      sortKey = historyTab ? 'updated' : 'created';
      direction = -1;
      pageNo = 1;
      render();
      break;
    case 'csv':
      exportRows(filtered());
      break;
    case 'print':
      printRows(filtered());
      break;
  }
}
document.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (el) {
    handleAction(el.dataset.action, el.dataset.id || '');
    return;
  }
  if (event.target.closest('#toggle')) {
    if (matchMedia('(max-width: 960px)').matches) menu(!document.body.classList.contains('open'));
    else {
      document.body.classList.toggle('collapsed');
      menu(false);
      drawTrend();
    }
  }
  if (event.target.closest('#backdrop,aside a')) menu(false);
  const link = event.target.closest('a[href^="#"]');
  if (link?.hash === '#content') {
    event.preventDefault();
    app.focus();
    return;
  }
  if (link && link.hash === location.hash && link.hash !== '#content') {
    event.preventDefault();
    onRoute();
  }
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && document.body.classList.contains('open')) {
    menu(false);
    $('#toggle').focus();
  }
});
document.addEventListener('input', (event) => {
  const el = event.target;
  if (el.form?.getAttribute('id') === 'filters') {
    filters = dataFrom(el.form);
    pageNo = 1;
    refreshList();
  }
  if (el.form?.getAttribute('id') === 'apply') $('#summary').innerHTML = summary(dataFrom(el.form));
});
document.addEventListener('change', (event) => {
  const el = event.target;
  if (el.id === 'role') {
    role = el.value;
    render();
    toast(role + ' demo mode · No authentication or security');
  }
  if (el.id === 'months') {
    months = Number(el.value);
    drawTrend();
  }
  if (el.form?.getAttribute('id') === 'employeeForm' && el.name === 'department') {
    el.form.elements.manager.innerHTML =
      options(db.managers.filter((m) => m.department === el.value)) ||
      '<option value="">Choose department first</option>';
  }
});
document.addEventListener('submit', (event) => {
  event.preventDefault();
  const form = event.target,
    row = dataFrom(form),
    { id, kind, manager } = form.dataset;
  switch (form.getAttribute('id')) {
    case 'apply':
      transact(
        (data) => applyLeave(data, row),
        (n) => n + ' submitted for approval.',
        form,
        'requests',
      );
      break;
    case 'decision': {
      if (!allowApproval() || !event.submitter) return;
      const status = event.submitter.value;
      transact(
        (data) => decide(data, id, status, row.remarks, manager),
        'Request ' + statusText[status].toLowerCase() + '.',
        form,
      );
      break;
    }
    case 'employeeForm':
    case 'typeForm': {
      if (!isHR()) return;
      const employee = form.getAttribute('id') === 'employeeForm';
      row.id = row.id.toUpperCase();
      transact(
        (data) => (employee ? saveEmployee : saveType)(data, row, id),
        employee ? 'Employee saved.' : 'Leave type saved.',
        form,
      );
      break;
    }
    case 'confirm':
      if (kind === 'reset') {
        try {
          const fresh = seedData();
          localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
          db = fresh;
          role = 'HR';
          months = 6;
          dialog.close();
          navigate('dashboard');
          toast('Demo data reset.');
        } catch (e) {
          showError(form, e);
        }
      } else if (isHR()) transact((data) => removeMaster(data, kind, id), 'Record deleted.', form);
      break;
  }
});
window.addEventListener('hashchange', onRoute);
window.addEventListener('resize', () => {
  menu(innerWidth <= 960 && document.body.classList.contains('open'));
  drawTrend();
});
window.addEventListener('storage', (event) => {
  if (event.key === STORAGE_KEY) {
    try {
      db = readData();
      dialog.close();
      render();
      toast('Data changed in another tab. Views refreshed.');
    } catch {
      toast('Local records could not be loaded. Check storage or reset the demo.', true);
    }
  }
});
try {
  db = readData();
} catch {
  app.innerHTML = `<article class="card pad"><h1>Demo storage unavailable</h1><p>Allow local storage in Chrome, or reset this project’s saved data if it is damaged.</p>${action('reset', 'Reset demo data', 'rotate-ccw')}</article>`;
}
if (db) render();
