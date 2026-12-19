# Domains in SE11

A domain defines a technical value space. All objects below belong in the same development package, for example ZHR_LEAVE. Reuse SAP's standard MANDT element and domain for the client key.

1. Open SE11, select **Domain**, enter one name below, then choose **Create**. Enter a short text describing its value space.
2. On **Definition**, set the type and length. Keep zero decimals, no conversion exit and the standard output length unless noted. For DATS use the SAP date display format. For INT4 accept the system length and sign settings. It stores a four-byte integer.
3. Enable **Lowercase** only for the indicated text domains. Leave value tables empty. These relationships are defined on table fields.
4. On **Value Range**, add the status values below only to ZLD_STATE. Save to the package, check and activate each domain before creating its elements.

| Domain | Type | Length or digits | Lowercase | Use |
|---|---|---|---|---|
| ZLD_EMPID | CHAR | 6 | No | EMP_ID |
| ZLD_NAME | CHAR | 50 | Yes | EMP_NAME, APPROVER_NAME |
| ZLD_DEPT | CHAR | 30 | Yes | DEPARTMENT |
| ZLD_JOB | CHAR | 30 | Yes | DESIGNATION |
| ZLD_EMAIL | CHAR | 100 | Yes | EMAIL |
| ZLD_DATE | DATS | 8 | No | JOIN_DATE, START_DATE, END_DATE, CREATED_ON, UPDATED_ON |
| ZLD_APRID | CHAR | 6 | No | APPROVER_ID |
| ZLD_TYPEID | CHAR | 4 | No | TYPE_ID |
| ZLD_TNAME | CHAR | 30 | Yes | TYPE_NAME |
| ZLD_DESC | CHAR | 80 | Yes | DESCRIPTION |
| ZLD_DAYS | INT4 | 10 | No | MAX_DAYS, TOTAL_DAYS |
| ZLD_REQID | CHAR | 10 | No | REQUEST_ID |
| ZLD_TEXT | CHAR | 255 | Yes | REASON, REMARKS |
| ZLD_STATE | CHAR | 1 | No | STATUS |
| ZLD_NR10 | NUMC | 10 | No | SNRO number length only |

**ZLD_STATE fixed single values**

| Low | Short text | Permitted next states |
|---|---|---|
| P | Pending | A or R |
| A | Approved | None |
| R | Rejected | None |

The domain restricts input on compatible screens. The class assigns P on insert and enforces decisions at update time. ZLD_TYPEID intentionally remains open so a new type can be configured without changing the domain. ZLD_DAYS must be positive for new leave types and requests. Validate that business rule in the maintenance process and application. ZLD_REQID is CHAR to accommodate prefixed development fixtures and zero-padded numbers.
