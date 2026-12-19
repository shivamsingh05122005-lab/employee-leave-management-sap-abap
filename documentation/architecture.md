# Architecture and execution paths

The two implementations share a data model and business rules. They have independent storage, identifiers, release processes and authorization assumptions.

## SAP application

```mermaid
sequenceDiagram
    participant U as Applicant
    participant A as ZAPPLY_LEAVE
    participant L as ZCL_LEAVE_MANAGER
    participant D as Client tables
    participant M as ZAPPROVE_LEAVE
    U->>A: Employee, type, dates and reason
    A->>L: APPLY_LEAVE
    L->>L: Authority and date checks
    L->>L: Enqueue employee
    L->>D: Read employee, type, manager and active intervals
    alt Invalid or overlapping
        L->>L: Roll back and dequeue
        L-->>A: ZCX_LEAVE
    else Valid
        L->>L: NUMBER_GET_NEXT
        L->>D: Insert P and commit
        L->>L: Dequeue employee
        L-->>A: Request ID
    end
    M->>L: GET_PENDING with manager ID
    L->>D: Select assigned P rows after authority check
    D-->>M: Pending list via SALV
    M->>L: APPROVE_LEAVE or REJECT_LEAVE
    L->>D: Change only matching assigned P row
    D-->>L: Number of affected rows
    L-->>M: Commit one change or reject stale action
```

[The manager class](../abap/classes/zcl_leave_manager.abap) is stateless. It owns transaction boundaries for each write. Do not invoke its commit-owning methods in a larger unit of work with other uncommitted changes. ZCX_LEAVE carries a user-facing detail string. The reports catch this checked exception and relevant database exceptions.

Two distinct concurrency problems use different mechanisms. A unique request ID cannot protect the absence of conflicting rows. Submissions acquire EZLV_EMP before the overlap query. Cooperating writers for the same employee must use that lock. Decisions change one existing row, so the SQL predicate rechecks the manager and pending state atomically. An unsuccessful write affects zero rows and is rolled back.

[The HR report](../abap/reports/zemployee_leave_report.abap) maps typed selection ranges to GET_LEAVE_DATA. The database performs the joins and row filtering. A single internal table is handed to DISPLAY_ALV. The toolbar depends on the SAP GUI installation. Avoid running unrestricted HR reports in a large client.

## Browser application

| Module | Responsibility |
|---|---|
| [data.js](../docs/js/data.js) | Relative sample data, UTC calendar helpers, local persistence and schema checks |
| [validation.js](../docs/js/validation.js) | Employee and type checks, interval conflicts, request creation and final decisions |
| [reports.js](../docs/js/reports.js) | Indexed joins, search, deterministic sort, CSV quoting and printable data |
| [app.js](../docs/js/app.js) | Hash routes, forms, dialogs, responsive navigation, charts and save lifecycle |
| [style.css](../docs/css/style.css) | Desktop layout, small-screen table handling and print-only stylesheet |

The app loads classic scripts in order and stores one versioned JSON record under `leaveflow.sap.demo.v1`. The current role and filters are transient. Reset replaces only this key. At save time the app reads a fresh snapshot, runs validation and persists only after success. Where available, Web Locks serializes cooperating tab writes. Storage events refresh other tabs. This remains an educational single-browser model. It has no shared server, trusted identity or production transaction guarantee.

Trend points count submissions by CREATED_ON in the last 3, 6 or 12 calendar months. The donut groups all requests by type. Clicking either filters the report. The active leave count deduplicates employees who have an approved request covering today. Dates use the browser's local calendar day and UTC day differences to avoid daylight-saving drift.

The browser uses inline SVG icons and a locally bundled font. All links are relative paths or hash routes. There is no SAP connector, background synchronization, analytics or web API.
