# Data model and integrity

The model uses four client-dependent transparent tables. Each candidate ID is unique within MANDT. Parent IDs in the request reference a single manager, employee and category for that client.

```mermaid
erDiagram
    ZAPPROVER ||--o{ ZEMPLOYEE : manages
    ZAPPROVER ||--o{ ZLEAVE_REQ : decides
    ZEMPLOYEE ||--o{ ZLEAVE_REQ : files
    ZLEAVE_TYPE ||--o{ ZLEAVE_REQ : categorizes
    ZAPPROVER {
        CLNT3 MANDT PK, FK
        CHAR6 APPROVER_ID PK
        CHAR50 APPROVER_NAME
        CHAR30 DEPARTMENT
        CHAR100 EMAIL
    }
    ZLEAVE_TYPE {
        CLNT3 MANDT PK, FK
        CHAR4 TYPE_ID PK
        CHAR30 TYPE_NAME
        CHAR80 DESCRIPTION
        INT4 MAX_DAYS
    }
    ZEMPLOYEE {
        CLNT3 MANDT PK, FK
        CHAR6 EMP_ID PK
        CHAR50 EMP_NAME
        CHAR30 DEPARTMENT
        CHAR30 DESIGNATION
        CHAR100 EMAIL
        DATS8 JOIN_DATE
        CHAR6 APPROVER_ID FK
    }
    ZLEAVE_REQ {
        CLNT3 MANDT PK, FK
        CHAR10 REQUEST_ID PK
        CHAR6 EMP_ID FK
        CHAR4 TYPE_ID FK
        DATS8 START_DATE
        DATS8 END_DATE
        INT4 TOTAL_DAYS
        CHAR255 REASON
        CHAR6 APPROVER_ID FK
        CHAR1 STATUS
        DATS8 CREATED_ON
        DATS8 UPDATED_ON
        CHAR255 REMARKS
    }
```

## Design choices

- Employee details and manager details are maintained once. A request uses IDs instead of duplicating names, department, email or leave descriptions.
- A request stores the assigned approver at creation. If E00101 changes department, older pending requests retain their original manager. Name and department displayed by the view reflect current master values. Auditable historical reporting would require a versioned master or additional snapshots.
- TOTAL_DAYS is deliberately stored as an inclusive calculation. A reconciliation check should flag rows where END_DATE precedes START_DATE or TOTAL_DAYS differs from the difference plus one.
- MAX_DAYS limits a single new request. Changes to that limit leave historical requests intact. Balances and accruals require a separate ledger.
- ZV_LEAVE is a read model. Each request should yield exactly one row when its three parents exist. A discrepancy between request and view counts in the same client calls for a left-join orphan check.
- Avoid cascading deletions. Look for employee and type references in ZLEAVE_REQ and manager references in both ZEMPLOYEE and ZLEAVE_REQ. Preserve the parent while any references exist.

## Worked example

In a test client, E00101 belongs to IT and reports to M00001. CASL has a limit of seven days. A request from 28 February through 1 March 2028 occupies three calendar days. A second request that starts on 1 March conflicts with it while its status is P or A. Starting on 2 March does not conflict. A rejection releases the interval.

## Object catalog

[Domains](../abap/ddic/domains.md) · [Elements and screen labels](../abap/ddic/data-elements.md) · [All table fields and technical settings](../abap/ddic/transparent-tables.md) · [Foreign keys](../abap/ddic/foreign-keys.md) · [View and optional manager query](../abap/ddic/database-view.md) · [Maintenance generator](../abap/ddic/tmg-configuration.md)
