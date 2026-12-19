# Verification record

## Executed locally

On 19 December 2026 the automated browser run used installed Google Chrome 159.0.8154.113 in an isolated headless profile on Windows. The test serves the static files under a repository subdirectory on loopback, then checks direct file launch. All results below concern the JavaScript application. The sample clock is relative to the date of first use or reset.

| Case | Steps and acceptance criteria | Result |
|---|---|---|
| D01 | Start fresh. Check 25 employees, 89 requests, 11 pending, 66 approved, 12 rejected and 3 on leave. | Passed |
| D02 | Check six points and four categories. Change to twelve and three months. Open current month, Casual Leave, current leave and pending filters from dashboard controls. | Passed |
| D03 | Open simulation explanation, collapse and expand sidebar, visit all eight routes and open a recent request. | Passed |
| E01 | Submit blank fields, malformed ID and E00101 again. Each must block the save. | Passed |
| E02 | Create E00126, search by email, inspect the profile, rename and transfer to Finance. Verify assigned manager selection and delete the unreferenced record. | Passed |
| E03 | Try deleting a referenced employee and type. Each must show a relationship error. | Passed |
| T01 | Add COMP, change maximum to six, verify persistence and delete it. Employee view hides edit controls. | Passed |
| L01 | Check required fields, reversed dates, overlapping dates and a request longer than seven CASL days. | Passed |
| L02 | Submit three inclusive days about 40 days ahead. Verify P, refresh and confirm 90 records and 12 pending. | Passed |
| M01 | Employee cannot decide in the UI. Manager filters by M00001, approves with remarks, and sees the saved remarks in history. | Passed |
| M02 | Final rows have no decision controls. Calling the decision function again fails. Reject a second request and reuse the released date. | Passed |
| R01 | Navigate pages, sort days both ways and combine employee, department, type, status and date predicates. Include the final day of an interval. | Passed |
| R02 | Search for a missing value, check zero matches and disabled CSV. Reverse dates to see validation. Clear filters. | Passed |
| R03 | Download a CSV containing all 91 records after mutations. Check row count, quote escaping and the leading formula guard. | Passed |
| R04 | Intercept window.print, verify all 91 rows and check print CSS hides navigation in Chrome print media. | Passed for invocation and layout. Native dialog and physical printing untested. |
| S01 | Cancel a reset and preserve changes. Confirm a reset and restore 89 rows. | Passed |
| S02 | Check all views at 320, 390, 768 and 1024 CSS pixels, the desktop at 1440, mobile drawer navigation and request details. Check document widths and monitor page, console and network errors. | Passed, no reported errors |
| S03 | Load with a repository path prefix and reload docs/index.html directly. | Passed |

[Rule tests](../tests/rules.cjs) also passed in Node.js. They cover five sample dates including leap day and New Year, invalid references, nonblank and length rules, pre-joining leave, active interval boundaries, wrong manager, repeated decisions and a report spanning two months.

Browser testing exposed a conflict between the employee/type ID input and the form's DOM id property. Form dispatch now uses getAttribute. The narrow dashboard originally clipped recent-request columns. It now shows employee, type and status with full details on selection. The regression suite covers both behaviors.

### Repeat

From the repository root with Node.js and Google Chrome installed, run the following. Playwright is only a development test dependency. The demo itself requires no installation.

```sh
node tests/rules.cjs
npm install --no-save --package-lock=false playwright-core@1.66.1
node tests/chrome.cjs
```

Set the SAVE_SCREENSHOTS environment variable to 1 for a run to regenerate the four browser screenshots. Tests use isolated storage. They do not reset the user's Chrome profile. Other browser engines, physical phones and screen reader behavior have not been verified.

## GitHub Pages

The [public demo](https://shivamsingh05122005-lab.github.io/employee-leave-management-sap-abap/) was deployed from `main` and `/docs`. The entry page, stylesheet, four application scripts, icon definitions, logo and font returned HTTP 200. All nine published responses matched the local files byte for byte.

## ABAP static review

abaplint 2.120.149 reported zero findings with its on-premise 750 setting for the seven ABAP sources. For the check, copies were named as class, test include and report files. Five temporary field layouts represented the four tables and the view. Basic public [abaplint dependency definitions](https://github.com/abaplint/deps/tree/a3620e7afd8066683cd3b50c212fb685146e4cc1) supplied exception base classes. Parser and syntax checks ran with unresolved external types tolerated. This check cannot establish the signatures of installed SAP objects or replace a syntax check on the target system.

## ABAP Cloud console checks

The separate [Eclipse ADT application](../abap/cloud/README.md) passed abaplint 2.120.149 in Cloud language mode. Using @abaplint/transpiler-cli and @abaplint/runtime 2.15.5 with [Open ABAP Core](https://github.com/open-abap/open-abap-core/tree/2cb1c4bef686e87ae53de9c9b51fcd7552d4c8a2), all 12 methods of LTC_LEAVEFLOW ran successfully. The checks include leap days, invalid and reversed dates, missing master records, maximum duration, overlapping requests, independent employees, manager assignment, one-time decisions, reapplication and reporting.

The same local runtime executed the console entry point. It returned three request rows in the expected order with durations of two, one and one days and statuses A, R and P. These are local transpiler results. SAP ADT activation and server-side ABAP Unit are separate checks.

## SAP test plan

**All cases below are unexecuted.** Run in a dedicated development client after following the [setup guide](sap-setup-guide.md). Record system release, client, execution date and evidence separately.

| Case | Test | Expected result |
|---|---|---|
| A01 | Activate the DDIC objects, lock object, two classes, local tests and four reports. Run syntax check and ATC. | All active. Investigate each finding and inspect generated lock signatures. |
| A02 | Run [six ABAP Unit methods](../abap/tests/leave_validation_tests.abap). | Same day 1, leap boundary 3 and year boundary 2. Reverse, impossible and initial dates raise ZCX_LEAVE. |
| A03 | Seed with wrong client, unchecked box or missing role. Then seed twice with correct setup and empty tables. | Denied cases write nothing. First valid run creates 75 requests. Second changes nothing. |
| A04 | Exercise invalid employee, missing manager, unknown type, blank reason, pre-joining start, invalid dates and excess duration. | Refused with no insert. Correct errors and verify the employee is unlocked. |
| A05 | Submit valid intervals for one employee in two parallel sessions, with a common endpoint. Repeat for different employees. | At most one conflicting request succeeds. Distinct employees can both proceed. Inspect SM12. |
| A06 | Try an unauthorized manager, another manager's ID, then two decisions on the same pending ID. | Unauthorized calls fail. Only one matching P row changes. Remarks from the winning update remain. |
| A07 | Check numeric ID length and noncollision with S keys. In an isolated setup test a missing interval. | Missing interval raises a controlled error, rolls back and releases the lock. |
| A08 | Test the report with blank ranges, multiple inclusions, exclusions, a window intersecting only the last day, and no matches. | Matches the view for this client. SALV sorts descending by start, filters and offers supported exports. Empty selection reports no matches. |
| A09 | Compare request/view keys and run the optional left join against a disposable orphan fixture. | Inner join omits unmatched records. The optional manager join retains a request missing its manager. |
| A10 | Verify restricted SM30 access, transaction start permissions, F4 help, field labels and isolation using different authorized test users and clients. | No direct editable request dialog or cross-client data exposure. Users see only their authorized operations. |
