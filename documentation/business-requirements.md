# Business requirements and acceptance criteria

HR needs one directory and a consistent record of leave decisions. Applicants need a request ID, managers need their pending queue, and HR needs an accurate report even when a leave period spans two reporting months.

| ID | Requirement | Acceptance evidence |
|---|---|---|
| BR01 | Identify employees and approvers | Unique employee ID, department, designation, joining date, email and valid manager. HR may add or edit master records. |
| BR02 | Configure categories | Casual, sick, earned and unpaid time off have a positive maximum per application. IDs remain stable. |
| BR03 | Apply | A known employee submits a type, two dates and a nonblank reason up to 255 characters. A valid request has a unique ID, P status, created date, last change date and copied manager. |
| BR04 | Count calendar days | Both endpoints count. Same-day leave is one day. Include weekends, holidays and leap days. Reject invalid dates, reversed periods, pre-joining leave and requests above the configured limit. |
| BR05 | Prevent a conflict | For the same employee, reject an intersecting P or A interval regardless of type. A shared endpoint conflicts. R records can be reapplied for. |
| BR06 | Decide once | Authorized managers select an assigned pending row, approve or reject it, optionally add remarks up to 255 characters, and set the change date. A second decision must fail. |
| BR07 | Consolidate | Filter by employee, department, type, status and intersecting leave dates. Report includes names, dates, days, reason and status. The browser exposes the reason in details and exports. |
| BR08 | Explore the portfolio | Use eight accessible browser views without a server. Keep edits after reload, support confirmed reset, show current totals and export all matched rows. |
| BR09 | Preserve relationships | Block browser deletion of referenced employees and categories. For SAP restrict master writes, deny request maintenance and enforce administrative checks. |

## Scope and decisions

- SAP applicant access is granted for individual employee IDs and manager access for individual manager IDs. HR reporting is a separate authorization. The demo is intentionally open to role switching and should contain fictional data only.
- Historical applications are allowed after the joining date. There is no advance-notice rule, yearly balance, working-day calendar, partial day, delegation, payroll posting, notification or cancellation workflow.
- The demo fixes five departments and one manager per department. HR chooses a department and sees its assigned manager. SAP uses maintained master records.
- Browser application IDs begin with LR. SAP-generated numbers are ten digits. Development seed IDs start with S. Never use these independent identifiers to synchronize systems.
