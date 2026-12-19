# Employee Leave Management System

**Shivam Singh** · SAP ABAP Technical Consultant portfolio

LeaveFlow demonstrates how an employee submits time off, how the assigned manager records a decision and how HR reviews the result. It includes classic SAP ABAP source and a separate interactive browser simulation.

**[Open the live LeaveFlow demo](https://shivamsingh05122005-lab.github.io/employee-leave-management-sap-abap/)** · Explore fictional requests, switch roles and export a report. Changes stay in your browser.

[Run locally](#run-the-browser-demo) · [Eclipse ADT console](abap/cloud/README.md) · [Classic SAP setup](documentation/sap-setup-guide.md) · [Test record](documentation/test-cases.md) · [40 interview questions](documentation/interview-preparation.md)

![LeaveFlow dashboard in Google Chrome](screenshots/dashboard.png)

## Business problem and objectives

Email threads and disconnected spreadsheets make it hard to spot overlapping absences, identify the current approver and reconcile totals. This project models one request per leave interval, applies consistent date rules and gives HR a joined report. It demonstrates Dictionary design, reusable ABAP logic, concurrency controls and an end-to-end workflow that can be explored without SAP access.

## What is included

| Component | Deliverable | Verification |
|---|---|---|
| Classic SAP source | Four executable report sources, manager class, checked exception and six ABAP Unit tests | Static abaplint checks only |
| ABAP Cloud for Eclipse ADT | Standalone console example using IF_OO_ADT_CLASSRUN, with in-memory leave rules and 12 tests | Cloud syntax lint and local transpiled tests passed |
| SAP configuration | Manual SE11, SE54, SU20, SU21, PFCG and SNRO instructions | Requires creation and activation in SAP |
| Interactive simulation | Eight responsive HTML5, CSS3 and vanilla JavaScript views, SVG charts and LocalStorage | Tested in Google Chrome and with Node.js rule checks |
| SAP backend execution | SAP GUI, ALV, database writes, roles, locks, ADT console and ABAP Unit | Activation and execution in SAP remain unverified. |

## Run the browser demo

Extract the ZIP, keep the directory structure intact and open [docs/index.html](docs/index.html) in Chrome. No build, API keys or backend are needed. For a consistent local HTTP origin you can also run `python -m http.server 8000 --bind 127.0.0.1 --directory docs` and open the address printed by Python in Chrome. Local storage belongs to the chosen browser and origin.

1. Review the dashboard totals and click a trend point or category to open a filtered report.
2. Choose **Employee** under **Demo role**. Apply for E00101, Shivam Singh, an IT Software Developer. Pick two days about 40 days ahead, choose Casual Leave and enter a reason.
3. Choose **Manager**, open **Approvals**, find the request, add remarks and decide. Inspect **Approval history**. Try an overlapping application to see how approved and rejected records differ.
4. Choose **HR** to maintain employees and leave types. Use **Leave Reports** to search, sort, paginate, print or export all filtered rows. Select a row for details and remarks.
5. Open **Project Architecture** for the technical overview. **Reset demo data** asks for confirmation before replacing local changes.

The browser simulates roles and provides no authentication or security. It never executes ABAP. Use fictional records only. The initial dataset contains 25 employees, five departments, five managers, four types and 89 requests. Dates are relative to initialization. Reset refreshes the sample dates. The independent SAP seed produces 75 requests.

## Architecture

```mermaid
flowchart TD
    subgraph SAP["Classic SAP system"]
      U["SAP GUI selection screens"] --> P["Application, approval and HR reports"]
      P --> C["ZCL_LEAVE_MANAGER"]
      C --> G["Authorization, enqueue and number range"]
      C --> T[("Four client-dependent tables")]
      T --> V["ZV_LEAVE"]
      V --> C
      C --> A["CL_SALV_TABLE"]
      S["Development seed"] --> T
    end
    subgraph Demo["Static browser simulation"]
      H["HTML and CSS"] --> J["JavaScript views and rules"]
      J <--> L[("LocalStorage")]
    end
```

The SAP reports use typed selection parameters, Open SQL, internal tables, work areas and object-oriented ALV. The browser computes its own statistics, stores local records and supports report downloads. See the [workflow and module map](documentation/architecture.md).

## Database schema

```mermaid
erDiagram
    ZAPPROVER ||--o{ ZEMPLOYEE : manages
    ZEMPLOYEE ||--o{ ZLEAVE_REQ : submits
    ZLEAVE_TYPE ||--o{ ZLEAVE_REQ : classifies
    ZAPPROVER ||--o{ ZLEAVE_REQ : reviews
    ZEMPLOYEE {
        CLNT MANDT PK
        CHAR6 EMP_ID PK
        CHAR6 APPROVER_ID FK
    }
    ZAPPROVER {
        CLNT MANDT PK
        CHAR6 APPROVER_ID PK
    }
    ZLEAVE_TYPE {
        CLNT MANDT PK
        CHAR4 TYPE_ID PK
        INT4 MAX_DAYS
    }
    ZLEAVE_REQ {
        CLNT MANDT PK
        CHAR10 REQUEST_ID PK
        CHAR6 EMP_ID FK
        CHAR4 TYPE_ID FK
        CHAR6 APPROVER_ID FK
        DATS START_DATE
        DATS END_DATE
        INT4 TOTAL_DAYS
        CHAR1 STATUS
    }
```

All relationships include the client. The request captures its approver at submission. P means pending, A approved and R rejected. Only P and A block intersecting intervals. The inclusive duration includes weekends and holidays. The configured maximum applies per request.

| Object | Purpose |
|---|---|
| ZEMPLOYEE | Employee name, department, designation, email, joining date and manager |
| ZAPPROVER | Manager identity, department and email |
| ZLEAVE_TYPE | Category name, description and maximum days |
| ZLEAVE_REQ | Employee, type, dates, days, reason, assigned manager, status, creation and update dates, remarks |
| ZV_LEAVE | Classic read-only inner join for employee, category, approver and request details |

[Full schema](documentation/database-design.md) · [SE11 field catalog](abap/ddic/transparent-tables.md) · [Business rules](documentation/business-requirements.md)

## Eclipse and SAP installation

For a BTP ABAP environment, start with the [Eclipse ADT console class and test include](abap/cloud/README.md). This example runs an in-memory workflow and prints the results through the ADT console interface. It does not require the custom tables or modify business data.

### Classic SAP implementation

Target Standard ABAP 7.50 or later in a dedicated development client. Follow the [installation guide](documentation/sap-setup-guide.md) for the exact object definitions, selection texts, authorizations and optional abapGit export.

| Transactions | Work |
|---|---|
| SE11, SE14 | Create domains, elements, four tables, keys, view and EZLV_EMP. Check database activation. |
| SE54, SM30 | Generate and restrict master and configuration maintenance. Keep request writes in the class. |
| SNRO | Create ZLV_REQ, ten digits, internal interval 01. |
| SU20, SU21, PFCG, SU53 | Set up fields, authorization objects and user-specific grants. Diagnose denials. |
| SE24, SE80, SE38 | Activate [ZCX_LEAVE](abap/classes/zcx_leave.abap), [ZCL_LEAVE_MANAGER](abap/classes/zcl_leave_manager.abap), its [tests](abap/tests/leave_validation_tests.abap) and the reports. |
| SM12, ST05, SAT | Inspect locks, SQL behavior and ABAP runtime. |

Start with [ZLEAVE_SEED_DATA](abap/reports/zleave_seed_data.abap) only in an empty authorized sandbox, or enter master records manually. Submit with [ZAPPLY_LEAVE](abap/reports/zapply_leave.abap), list and decide with [ZAPPROVE_LEAVE](abap/reports/zapprove_leave.abap), then filter [ZEMPLOYEE_LEAVE_REPORT](abap/reports/zemployee_leave_report.abap).

## Screenshots

These captures show the Chrome simulation using fictional records.

| Manager review | Filterable report |
|---|---|
| ![Decision dialog](screenshots/approval.png) | ![Leave report](screenshots/reports.png) |

[Open the mobile dashboard screenshot](screenshots/mobile.png)

## Tests

Run `node tests/rules.cjs` for date, validation and decision checks. To run the browser suite, install Google Chrome and use the following from this folder.

```sh
npm install --no-save --package-lock=false playwright-core@1.66.1
node tests/chrome.cjs
```

See the [executed results and SAP test plan](documentation/test-cases.md). The print handler and print layout were checked in Chrome. The native dialog and printer were outside the test.

## GitHub Pages deployment

This project is published from `main` and `/docs`. To deploy your own copy from the ZIP, create an empty repository named `employee-leave-management-sap-abap` on GitHub. From the extracted folder, replace YOUR-USERNAME with your account or organization.

```sh
git init -b main
git add .
git commit -m "Build employee leave management with ABAP and a browser simulation"
git remote add origin https://github.com/YOUR-USERNAME/employee-leave-management-sap-abap.git
git push -u origin main
```

In the repository, open **Settings → Pages**. Under **Build and deployment** choose **Deploy from a branch**, select **main** and **/docs**, then save. Check the Pages deployment status, open the published address and replace the live demo line above. The entry point uses relative assets, hash navigation and a .nojekyll file. See [GitHub Pages publishing sources](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

## Known limitations and next steps

- Browser data stays on one origin and can be cleared or modified locally. The app has no shared backend, real identity or SAP connection.
- SAP setup is manual. Test release-specific function signatures, permissions, lock behavior, DDIC objects and exports before relying on them. The configuration guide describes master maintenance controls that still need to be implemented on the target system.
- The project records the latest decision. It does not implement an immutable change log, annual balances, accruals, half-days, holiday calendars, notifications or payroll integration.
- Future work could add a decision history table, a leave entitlement ledger, factory calendar rules, delegated approvals and an authenticated SAP service for a separate web client.

## Author and licensing

**Shivam Singh** · Employee Leave Management System · SAP ABAP portfolio

Project code is under the [MIT License](LICENSE). Bundled [Inter](docs/assets/Inter-LICENSE.txt) and [Lucide icons](docs/assets/Lucide-LICENSE.txt) retain their respective licenses.
