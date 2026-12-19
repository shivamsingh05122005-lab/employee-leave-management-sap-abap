# Foreign keys and client isolation

Every custom primary key starts with MANDT. Standard Open SQL scopes each operation on these four tables to the current logon client. Do not use cross-client additions. Treat the four IDs as unique within their own table and client.

| Foreign key table | Check table | Field pairs, child → parent | Cardinality |
|---|---|---|---|
| ZAPPROVER | T000 | MANDT → MANDT | 1:CN |
| ZEMPLOYEE | T000 | MANDT → MANDT | 1:CN |
| ZLEAVE_TYPE | T000 | MANDT → MANDT | 1:CN |
| ZLEAVE_REQ | T000 | MANDT → MANDT | 1:CN |
| ZEMPLOYEE | ZAPPROVER | MANDT → MANDT, APPROVER_ID → APPROVER_ID | 1:CN |
| ZLEAVE_REQ | ZEMPLOYEE | MANDT → MANDT, EMP_ID → EMP_ID | 1:CN |
| ZLEAVE_REQ | ZLEAVE_TYPE | MANDT → MANDT, TYPE_ID → TYPE_ID | 1:CN |
| ZLEAVE_REQ | ZAPPROVER | MANDT → MANDT, APPROVER_ID → APPROVER_ID | 1:CN |

Each child has one required parent. A parent may have zero through many children. An employee's current manager can change. The request's stored manager remains responsible for that request.

## SE11 procedure

1. Activate the parent. Open the child table in Change mode. On **Fields**, place the cursor on the business ID or client field being checked. Choose **Foreign keys**.
2. Enter the check table and review the proposed mapping. Include the client pair for every custom relationship. Use the same data elements at each end and avoid generic field assignments.
3. Supply the relationship description and cardinality 1:CN. Use a key-field category for the client and a non-key-field category for the other child fields. Enable the screen input check where supported. Copy, save, check and reactivate.
4. Inspect the relationships in the Dictionary graphic. In the restricted master dialog test an unrecognized manager and verify the check. Confirm all required IDs are populated and the application rejects invalid references on save.

DDIC relationships support screen checks and value help. Direct Open SQL writes can bypass them. Protect master deletion separately, preserve referenced rows, and reconcile orphan keys using the report checks in [database design](../../documentation/database-design.md).
