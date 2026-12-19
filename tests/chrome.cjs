// Run from the repository root with playwright-core installed and Chrome on this machine.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs'),
  path = require('node:path'),
  http = require('node:http');
const { pathToFileURL } = require('node:url');
const docs = path.resolve(__dirname, '../docs');
const prefix = '/employee-leave-management-sap-abap/';
const mime = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
};
const server = http.createServer((req, res) => {
  const relative = req.url.slice(prefix.length) || 'index.html';
  const file = path.resolve(docs, relative);
  if (
    !req.url.startsWith(prefix) ||
    !file.startsWith(docs + path.sep) ||
    !fs.existsSync(file) ||
    !fs.statSync(file).isFile()
  ) {
    res.writeHead(404);
    res.end();
    return;
  }
  res.setHeader('Content-Type', mime[path.extname(file)] || 'text/plain');
  fs.createReadStream(file).pipe(res);
});
async function suite() {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const start = `http://127.0.0.1:${server.address().port}${prefix}`;
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 1050 } });
    const errors = [];
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('response', (r) => {
      if (!r.ok()) errors.push(r.url());
    });
    p.on('requestfailed', (r) => errors.push(r.url()));
    p.setDefaultTimeout(4000);
    const loc = (s) => p.locator(s),
      click = (s) => loc(s).first().click(),
      act = (name) => click(`[data-action="${name}"]`);
    const field = (k) => loc(`[name="${k}"]:visible`).last(),
      fill = (k, v) => field(k).fill(v),
      choose = (k, v) => field(k).selectOption(v);
    const nav = async (k) => {
      await click('nav a[href="#' + k + '"]');
      await loc('nav a[href="#' + k + '"][aria-current]').waitFor({ state: 'attached' });
    };
    const text = async (s) => {
        await loc(s).first().waitFor();
        return loc(s).first().innerText();
      },
      count = (s) => loc(s).count();
    const data = () => p.evaluate(() => JSON.parse(localStorage.getItem(STORAGE_KEY)));
    const shot = async (name) => {
      await p.mouse.move(2, 2);
      if (process.env.SAVE_SCREENSHOTS)
        await p.screenshot({
          path: path.resolve(__dirname, '../screenshots', name + '.png'),
          fullPage: true,
        });
    };
    const closed = () => loc('dialog').waitFor({ state: 'hidden' });
    const submit = async () =>
      click('dialog[open] button[type="submit"],dialog[open] button:not([type])');
    const pass = (message) => console.log('PASS', message);
    await p.goto(start);
    await p.evaluate(() => document.fonts.ready);
    console.log('Chrome', browser.version());
    assert.deepEqual(await p.locator('.metric b').allInnerTexts(), ['25', '89', '11', '66', '12', '3']);
    assert.equal(await count('.point'), 6);
    assert.equal(await count('.legend button'), 4);
    await shot('dashboard');
    assert.equal(
      await p.evaluate(() =>
        [...document.querySelectorAll('svg.icon')].every((el) => el.childElementCount > 0),
      ),
      true,
    );
    await act('about');
    assert.match(await text('dialog'), /no authentication/i);
    await act('close');
    await click('#toggle');
    assert.ok(await loc('#sidebar').isHidden());
    await click('#toggle');
    await loc('#months').selectOption('12');
    assert.equal(await count('.point'), 12);
    await loc('#months').selectOption('3');
    assert.equal(await count('.point'), 3);
    await loc('.point').last().click();
    await loc('#filters').waitFor();
    assert.match(await text('.pager'), /of 22/);
    await act('clear');
    assert.match(await text('.pager'), /of 89/);
    await nav('dashboard');
    await click('.legend button');
    await loc('#filters').waitFor();
    assert.equal(await field('type').inputValue(), 'CASL');
    await nav('dashboard');
    await click('[data-id="today"]');
    await loc('#filters').waitFor();
    assert.equal(await count('tbody tr'), 3);
    await nav('dashboard');
    await click('[data-id="P"]');
    await loc('#filters').waitFor();
    assert.equal(await field('status').inputValue(), 'P');
    await nav('dashboard');
    await click('.recent .link');
    await loc('#filters').waitFor();
    assert.match(await text('.pager'), /89/);
    pass('navigation, simulation info, charts, dashboard totals and filtered links');
    await nav('employees');
    await act('employee');
    await submit();
    assert.ok(await count('dialog :invalid'));
    await fill('id', 'oops');
    await fill('name', 'Test Person');
    await fill('email', 'tester@example.com');
    await fill('designation', 'Analyst');
    await choose('department', 'IT');
    await fill('joined', '2020-02-29');
    await submit();
    assert.match(await text('dialog .error'), /five digits/);
    await fill('id', 'E00101');
    await submit();
    assert.match(await text('dialog .error'), /already/);
    await fill('id', 'E00126');
    await submit();
    await closed();
    assert.equal((await data()).employees.length, 26);
    await fill('search', 'tester@');
    assert.equal(await count('tbody tr'), 1);
    await click('button[data-action="profile"]');
    assert.match(await text('dialog'), /Kavita Rao/);
    await click('dialog [data-action="employee"]');
    await fill('name', 'Demo Updated');
    await choose('department', 'Finance');
    await submit();
    await closed();
    assert.match(await text('tbody'), /Demo Updated/);
    await act('deleteEmployee');
    await submit();
    await closed();
    assert.equal((await data()).employees.length, 25);
    await act('clear');
    await act('deleteEmployee');
    await submit();
    assert.match(await text('dialog .error'), /linked/);
    await act('close');
    await choose('department', 'Finance');
    assert.equal(await count('tbody tr'), 5);
    await nav('types');
    await act('type');
    await fill('id', 'COMP');
    await fill('name', 'Compensation');
    await fill('description', 'Time in lieu');
    await fill('max', '4');
    await submit();
    await closed();
    await click('button[data-id="COMP"][data-action="type"]');
    await fill('max', '6');
    await submit();
    await closed();
    assert.equal((await data()).types.at(-1).max, 6);
    await click('[data-id="COMP"][data-action="deleteType"]');
    await submit();
    await closed();
    assert.equal((await data()).types.length, 4);
    await act('deleteType');
    await submit();
    assert.match(await text('dialog .error'), /linked/);
    await act('close');
    pass(
      'employee add, invalid and duplicate IDs, edit, profile, search, department, delete, type changes and linked-record protection',
    );
    await loc('#role').selectOption('Employee');
    assert.equal(await count('[data-action="type"]'), 0);
    await nav('approvals');
    await act('detail');
    assert.equal(await count('#decision'), 0);
    await act('close');
    await nav('apply');
    assert.equal(await field('emp').inputValue(), 'E00101');
    await click('#apply button');
    assert.ok(await count('#apply :invalid'));
    const [date, late, later, after] = await p.evaluate(() =>
      [1, 40, 42, 60].map((n) => addDays(today(), n)),
    );
    await choose('type', 'CASL');
    await fill('start', later);
    await fill('end', late);
    await fill('reason', '=demo, "test"');
    await click('#apply button');
    assert.match(await text('#apply .error'), /valid dates/);
    await fill('start', date);
    await fill('end', date);
    await click('#apply button');
    assert.match(await text('#apply .error'), /overlap/);
    await fill('start', late);
    await fill('end', after);
    await click('#apply button');
    assert.match(await text('#apply .error'), /up to 7/);
    await fill('end', later);
    assert.match(await text('#summary'), /3 calendar days/);
    await click('#apply button');
    await loc('#filters').waitFor();
    const added = (await data()).requests.at(-1);
    assert.equal(added.status, 'P');
    assert.equal(added.days, 3);
    await p.reload();
    assert.equal((await data()).requests.length, 90);
    assert.match(await text('tbody'), new RegExp(added.id));
    await nav('dashboard');
    assert.equal(await text('.metric:nth-child(3) b'), '12');
    pass(
      'employee role, required fields, invalid range, overlap, max days, inclusive submission, storage, refresh, live dashboard',
    );
    await loc('#role').selectOption('Manager');
    await nav('approvals');
    await choose('manager', 'M00001');
    await fill('search', added.id);
    await act('detail');
    await fill('remarks', 'Agreed');
    await click('#decision .approve');
    await closed();
    assert.equal((await data()).requests.at(-1).status, 'A');
    await act('history');
    await act('detail');
    assert.match(await text('dialog'), /Agreed/);
    assert.equal(await count('#decision'), 0);
    await act('close');
    assert.equal(
      await p.evaluate(() => {
        try {
          decide(db, db.requests.at(-1).id, 'R', '', 'M00001');
          return false;
        } catch (e) {
          return e.message.includes('no longer pending');
        }
      }),
      true,
    );
    await act('clear');
    await act('pending');
    await act('detail');
    await fill('remarks', 'Choose another date');
    await click('#decision .reject');
    await closed();
    assert.equal((await data()).requests.at(-2).status, 'R');
    await nav('apply');
    await choose('emp', 'E00101');
    await choose('type', 'SICK');
    await fill('start', date);
    await fill('end', date);
    await fill('reason', 'Check-up');
    await click('#apply button');
    await loc('#filters').waitFor();
    pass('manager queue, approval, history, repeated decision prevention, rejection, reapplication');
    await nav('reports');
    await act('next');
    assert.match(await text('.pager'), /11–20/);
    await act('prev');
    await click('th [data-id="days"]');
    assert.equal(await text('tbody td:nth-child(5)'), '1');
    await click('th [data-id="days"]');
    assert.equal(await text('tbody td:nth-child(5)'), '4');
    await choose('emp', 'E00101');
    await choose('department', 'IT');
    await choose('type', 'CASL');
    await choose('status', 'A');
    await fill('start', later);
    await fill('end', later);
    assert.equal(await count('tbody tr'), 1);
    await fill('search', 'nothing matches');
    assert.equal(await count('tbody tr'), 0);
    assert.ok(await loc('[data-action="csv"]').isDisabled());
    await fill('search', '');
    await fill('start', after);
    assert.ok(await loc('#filters .error').isVisible());
    await act('clear');
    const download = p.waitForEvent('download');
    await act('csv');
    const csv = fs.readFileSync(await (await download).path(), 'utf8');
    assert.equal(csv.split('\r\n').length, 92);
    assert.ok(csv.includes('\'=demo, ""test""'));
    // Intercept the native print call and check the document that Chrome would print.
    await p.evaluate(() => {
      window.print = () => {
        window.printed = true;
      };
    });
    await act('print');
    assert.equal(await p.evaluate(() => window.printed), true);
    assert.equal(await count('#print tbody tr'), 91);
    await p.emulateMedia({ media: 'print' });
    assert.ok(await loc('#print').isVisible());
    assert.ok(await loc('#sidebar').isHidden());
    await p.emulateMedia({ media: 'screen' });
    await nav('architecture');
    assert.match(await text('#content'), /ZCL_LEAVE_MANAGER/);
    await act('reset');
    await act('close');
    assert.equal((await data()).requests.length, 91);
    await act('reset');
    await submit();
    await closed();
    await loc('.metric').first().waitFor();
    assert.equal((await data()).requests.length, 89);
    pass(
      'report filters, empty and invalid states, page controls, numeric sorting, CSV contents, print layout, architecture, reset and cancel',
    );
    await nav('reports');
    await choose('department', 'IT');
    await p.reload();
    await p.evaluate(() => document.fonts.ready);
    await shot('reports');
    await nav('approvals');
    await act('detail');
    await shot('approval');
    await act('close');
    await nav('dashboard');
    for (const width of [390, 320, 768, 1024]) {
      await p.setViewportSize({ width, height: 844 });
      for (const name of [
        'dashboard',
        'employees',
        'types',
        'requests',
        'apply',
        'approvals',
        'reports',
        'architecture',
      ]) {
        if (width <= 960) await click('#toggle');
        await nav(name);
        await p.waitForTimeout(40);
        assert.ok(
          await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          name + ' overflows at ' + width,
        );
        if (width === 390 && name === 'dashboard') {
          await shot('mobile');
          await click('.recent tbody tr');
          await closedIfOpen();
        }
      }
    }
    async function closedIfOpen() {
      await loc('dialog[open]').waitFor();
      await act('close');
    }
    await p.goto(pathToFileURL(path.join(docs, 'index.html')).href);
    assert.equal(await count('.metric'), 6);
    await p.reload();
    assert.equal(await count('.point'), 6);
    assert.deepEqual(errors, []);
    pass(
      'all eight views at 320, 390, 768 and 1024 px, mobile navigation, direct HTML launch, subdirectory assets and clean console',
    );
  } finally {
    await browser.close();
  }
}
suite()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => server.close());
