# Transparent tables

Create the tables in the order shown after activating [domains](domains.md) and [elements](data-elements.md).

1. In SE11 choose **Database table**, enter the name and create the table. Supply its description, delivery class and maintenance setting below.
2. On **Fields** copy each row in order. Mark the first two fields as keys, disallow null values on key fields, and use the named elements. SAP supplies types and lengths. No included structures are needed.
3. Choose **Technical settings**. Use the starting values below, disable buffering and leave logging to the system audit policy. Choose **Extras → Enhancement category → Cannot be enhanced** for this fixed training model.
4. Save, check, activate and inspect the activation log. Maintain [foreign keys](foreign-keys.md) when the referenced table is active. Reactivate after each structural change. Confirm the active runtime object and use SE14 to investigate any mismatch with the database.

| Table | Description | Delivery | Data class | Size category | Maintenance |
|---|---|---|---|---|---|
| ZAPPROVER | Manager directory | A | APPL0 | 0 | Allowed with restricted TMG |
| ZLEAVE_TYPE | Leave configuration | C | APPL2 | 0 | Allowed with restricted TMG |
| ZEMPLOYEE | Employee master | A | APPL0 | 0 | Allowed with restricted TMG |
| ZLEAVE_REQ | Leave transactions | A | APPL1 | 1 | Display/maintenance not allowed |

Class A holds application data. C holds client-specific customizing. Revisit size categories with Basis according to the actual platform and volume. Keep request writes inside the application. Configure SM30 permissions separately.

### ZAPPROVER

| Order | Field | Key | Data element | Type |
|---|---|---|---|---|
| 1 | MANDT | Yes | MANDT | CLNT 3 |
| 2 | APPROVER_ID | Yes | ZLV_APPROVER_ID | CHAR 6 |
| 3 | APPROVER_NAME |  | ZLV_APPROVER_NAME | CHAR 50 |
| 4 | DEPARTMENT |  | ZLV_DEPARTMENT | CHAR 30 |
| 5 | EMAIL |  | ZLV_EMAIL | CHAR 100 |

### ZLEAVE_TYPE

| Order | Field | Key | Data element | Type |
|---|---|---|---|---|
| 1 | MANDT | Yes | MANDT | CLNT 3 |
| 2 | TYPE_ID | Yes | ZLV_TYPE_ID | CHAR 4 |
| 3 | TYPE_NAME |  | ZLV_TYPE_NAME | CHAR 30 |
| 4 | DESCRIPTION |  | ZLV_DESCRIPTION | CHAR 80 |
| 5 | MAX_DAYS |  | ZLV_MAX_DAYS | INT4 |

### ZEMPLOYEE

| Order | Field | Key | Data element | Type |
|---|---|---|---|---|
| 1 | MANDT | Yes | MANDT | CLNT 3 |
| 2 | EMP_ID | Yes | ZLV_EMP_ID | CHAR 6 |
| 3 | EMP_NAME |  | ZLV_EMP_NAME | CHAR 50 |
| 4 | DEPARTMENT |  | ZLV_DEPARTMENT | CHAR 30 |
| 5 | DESIGNATION |  | ZLV_DESIGNATION | CHAR 30 |
| 6 | EMAIL |  | ZLV_EMAIL | CHAR 100 |
| 7 | JOIN_DATE |  | ZLV_JOIN_DATE | DATS 8 |
| 8 | APPROVER_ID |  | ZLV_APPROVER_ID | CHAR 6 |

### ZLEAVE_REQ

| Order | Field | Key | Data element | Type |
|---|---|---|---|---|
| 1 | MANDT | Yes | MANDT | CLNT 3 |
| 2 | REQUEST_ID | Yes | ZLV_REQUEST_ID | CHAR 10 |
| 3 | EMP_ID |  | ZLV_EMP_ID | CHAR 6 |
| 4 | TYPE_ID |  | ZLV_TYPE_ID | CHAR 4 |
| 5 | START_DATE |  | ZLV_START_DATE | DATS 8 |
| 6 | END_DATE |  | ZLV_END_DATE | DATS 8 |
| 7 | TOTAL_DAYS |  | ZLV_TOTAL_DAYS | INT4 |
| 8 | REASON |  | ZLV_REASON | CHAR 255 |
| 9 | APPROVER_ID |  | ZLV_APPROVER_ID | CHAR 6 |
| 10 | STATUS |  | ZLV_STATUS | CHAR 1 |
| 11 | CREATED_ON |  | ZLV_CREATED_ON | DATS 8 |
| 12 | UPDATED_ON |  | ZLV_UPDATED_ON | DATS 8 |
| 13 | REMARKS |  | ZLV_REMARKS | CHAR 255 |

### Index candidates

Start with each primary index. For larger clients use ST05 to evaluate ZLEAVE_REQ~Z01 on MANDT, EMP_ID, STATUS, START_DATE and Z02 on MANDT, APPROVER_ID, STATUS. In SE11 select **Indexes → Create**, choose non-unique, enter the fields in order, save and activate only after measuring representative reads and inserts. END_DATE remains an additional condition. An index alone cannot enforce non-overlap.
