# Restricted table maintenance

Use the Table Maintenance Generator for the three small master and configuration tables. Keep ZLEAVE_REQ and ZV_LEAVE outside editable maintenance. A decision needs the authority, manager ownership and conditional update in ZCL_LEAVE_MANAGER.

| Table | Authorization group | Function group | Style | Overview / single | Recording |
|---|---|---|---|---|---|
| ZAPPROVER | ZLMA | ZFG_LV_APR | One-step | 0100 / none | No automatic recording |
| ZEMPLOYEE | ZLMA | ZFG_LV_EMP | Two-step | 0100 / 0200 | No automatic recording |
| ZLEAVE_TYPE | ZLCF | ZFG_LV_TYP | One-step | 0100 / none | Standard customizing recording |

## Configure

1. In SE11 check delivery class and maintenance settings against [the table specifications](transparent-tables.md). Activate tables and foreign keys first.
2. In SE54 maintain authorization groups ZLMA (HR master) and ZLCF (leave configuration) and assign them to the respective tables. Confirm these names are unused or approved by Basis. Avoid the unclassified group.
3. From SE11 use **Utilities → Table Maintenance Generator**, or open SE54, enter the table and choose the generated maintenance dialog. Enter the authorization group, package and dedicated function group. Create that function group in SE80 if needed.
4. Choose one-step for inline editing of compact rows. Choose two-step for the employee overview plus a detail screen for the longer email, designation and routing fields. Assign the screen numbers in the table, using free numbers within that function group. Set recording as shown and follow the client transport policy.
5. Generate, record the generated objects in a workbench request and activate the function group. Recheck the table assignment, field layout, read-only keys and input checks. Regenerate affected screens after DDIC changes. Keep custom validation in maintenance events or supported includes so regeneration preserves it.
6. In PFCG grant only the required transaction and group. For SM30, review S_TCODE and S_TABU_DIS with DICBERCLS ZLMA or ZLCF and ACTVT 03 for display or 02 for restricted change. Check any effective S_TABU_NAM authorizations too. Test with separate users and inspect SU53 for unexpected denials. An approver role needs no table edit permission.

## Operate and verify

In an isolated client, use SM30 with the table name. Display first. For an authorized change, maintain managers before employees. For types, enter a unique four-character ID and positive MAX_DAYS. Verify the manager is appropriate to the department, save, and redisplay. Use a sandbox when testing deletions.

Generated checks alone do not protect referenced parent deletion or every business rule. Restrict master changes to trained administrators. Before a wider rollout, enforce positive limits and mandatory fields in event 01 and block deletion of referenced parents in event 03, or replace direct master editing with a validated maintenance application. Check both employee and request references to managers. No such custom TMG events are installed by these source files.

See [SAP's Dictionary FAQ](https://help.sap.com/docs/SUPPORT_CONTENT/abaptools/3362709555.html) for maintenance entry points.
