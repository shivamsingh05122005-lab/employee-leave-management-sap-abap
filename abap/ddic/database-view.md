# ZV_LEAVE reporting view

Create a classic database view in SE11 after activating all four tables. SAP documents the inner join behavior in [DDIC database views](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/ABENDDIC_DATABASE_VIEWS.html).

1. Choose **View**, enter ZV_LEAVE, choose **Create → Database view** and enter “Consolidated employee leave”.
2. On **Tables/Join conditions**, add ZLEAVE_REQ first, then ZEMPLOYEE, ZLEAVE_TYPE and ZAPPROVER. Use the foreign key proposal as a starting point. Retain these six conditions only.

| Left field | Operator | Right field |
|---|---|---|
| ZLEAVE_REQ-MANDT | = | ZEMPLOYEE-MANDT |
| ZLEAVE_REQ-EMP_ID | = | ZEMPLOYEE-EMP_ID |
| ZLEAVE_REQ-MANDT | = | ZLEAVE_TYPE-MANDT |
| ZLEAVE_REQ-TYPE_ID | = | ZLEAVE_TYPE-TYPE_ID |
| ZLEAVE_REQ-MANDT | = | ZAPPROVER-MANDT |
| ZLEAVE_REQ-APPROVER_ID | = | ZAPPROVER-APPROVER_ID |

3. On **View fields**, project the following in order. Keep the first two fields together as the request key. Select each name once. TYPE_ID and APPROVER_ID support filtering even though the ALV presents names.

| Position | Field in view | Source table | Source field |
|---|---|---|---|
| 1 | MANDT | ZLEAVE_REQ | MANDT |
| 2 | REQUEST_ID | ZLEAVE_REQ | REQUEST_ID |
| 3 | EMP_ID | ZLEAVE_REQ | EMP_ID |
| 4 | EMP_NAME | ZEMPLOYEE | EMP_NAME |
| 5 | DEPARTMENT | ZEMPLOYEE | DEPARTMENT |
| 6 | TYPE_ID | ZLEAVE_REQ | TYPE_ID |
| 7 | TYPE_NAME | ZLEAVE_TYPE | TYPE_NAME |
| 8 | START_DATE | ZLEAVE_REQ | START_DATE |
| 9 | END_DATE | ZLEAVE_REQ | END_DATE |
| 10 | TOTAL_DAYS | ZLEAVE_REQ | TOTAL_DAYS |
| 11 | APPROVER_ID | ZLEAVE_REQ | APPROVER_ID |
| 12 | APPROVER_NAME | ZAPPROVER | APPROVER_NAME |
| 13 | STATUS | ZLEAVE_REQ | STATUS |
| 14 | REASON | ZLEAVE_REQ | REASON |

4. Leave selection conditions empty. Set read-only status and disable buffering. Save, check and activate. Check that MANDT is first so Open SQL automatically uses the current client. Preview with permitted test credentials. Compare key counts with ZLEAVE_REQ in the same client.
5. A missing employee, leave type or manager excludes a request from this inner join. A manager change on the employee record must not hide older requests. Join using the manager on ZLEAVE_REQ.

## Optional approver diagnostic

In an authorized reconciliation report, retain requests whose manager row is absent. Implicit client handling supplies the client conditions. An unmatched name is initial in the result. The right-hand table must stay out of restrictive WHERE predicates, or the optional match can be lost.

```abap
AUTHORITY-CHECK OBJECT 'ZLV_REPORT' ID 'ACTVT' FIELD '03'.
IF sy-subrc <> 0.
  MESSAGE 'Report access denied.' TYPE 'E'.
ENDIF.
SELECT r~request_id, e~emp_name, t~type_name, r~approver_id,
       a~approver_name, r~status
  FROM zleave_req AS r
  INNER JOIN zemployee AS e ON e~emp_id = r~emp_id
  INNER JOIN zleave_type AS t ON t~type_id = r~type_id
  LEFT OUTER JOIN zapprover AS a ON a~approver_id = r~approver_id
  INTO TABLE @DATA(lt_diagnostic).
```

For a complete orphan audit, use left joins for all three parents and inspect their returned keys.
