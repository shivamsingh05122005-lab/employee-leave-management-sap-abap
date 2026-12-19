# SAP installation and verification

Target classic Standard ABAP 7.50 or newer, SAP GUI and an isolated, authorized development client. This is a source distribution. The Markdown specifications describe objects to create manually. No SAP connection, transport, credentials or configuration are bundled.

## 1. Create the Dictionary layer

1. Agree on a package such as ZHR_LEAVE and a workbench request. Use a dedicated, initially empty development sandbox for optional sample data. Check for name conflicts first. Never replace unrelated objects.
2. In SE11 activate [domains](../abap/ddic/domains.md), [data elements](../abap/ddic/data-elements.md), [tables](../abap/ddic/transparent-tables.md), [foreign keys](../abap/ddic/foreign-keys.md) and [ZV_LEAVE](../abap/ddic/database-view.md) in that order. Reuse MANDT. Confirm active database objects in SE11 and consult SE14 on a mismatch.
3. Create lock object **EZLV_EMP** in SE11. Add ZEMPLOYEE as the primary table in exclusive mode E. Retain MANDT and EMP_ID as lock parameters. Activate and verify ENQUEUE_EZLV_EMP and DEQUEUE_EZLV_EMP in SE37. Check the scope, key and synchronous release parameters against the class. Observe locks in SM12. The class uses dialog ownership with _SCOPE = 1, followed by explicit release on success or handled failure. See [SAP lock lifetime](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/sap-locks).
4. In SNRO create **ZLV_REQ** with number length domain ZLD_NR10, no subobject, no fiscal year dependency and no cycling. Choose internal assignment. In the target client, maintain interval **01** from **0000000001** to **9999999999**. Leave the initial current level at zero for a fresh interval. Confirm interval setup per client after transport. Never reset a used interval. The class uses [NUMBER_GET_NEXT](https://help.sap.com/docs/SAP_NETWEAVER_731_BW_ABAP/5db4c2a406234b6995553939c79da063/48dfd277ab21280ce10000000a42189c.html). Gaps from rollback or buffering are acceptable. The S-prefixed development records occupy a separate key space.
5. Configure [restricted maintenance](../abap/ddic/tmg-configuration.md) if needed. Leave request maintenance disabled. For the optional seed, leave all four tables empty until step 4 below.

## 2. Define authorizations before compiling the class

Create SU20 fields ZLV_EMP based on ZLV_EMP_ID and ZLV_APR based on ZLV_APPROVER_ID. In SU21 create an application object class such as ZLVE and the following objects. Reuse the standard ACTVT field. Assign activities in SU21. Maintain role values in PFCG, generate the profiles, assign users and run user comparison.

| Object | Fields and concrete example | Purpose |
|---|---|---|
| ZLV_APPLY | ACTVT 01, ZLV_EMP E00101 | Submit for this employee and check their details or overlap |
| ZLV_APPR | ACTVT 02, ZLV_APR M00001 | Read and decide this manager's pending requests |
| ZLV_REPORT | ACTVT 03 | HR reporting across this client, including reasons |
| ZLV_SEED | ACTVT 01 | Disposable development data setup only |

The mapping is the set of specific IDs granted to the current SAP account. For example, give one test user a role with ZLV_APR M00001 and a second user M00002. Entering an ID on the screen cannot grant its authorization. Avoid wildcard and range grants. Remove test roles after use. Restrict transaction or program start privileges separately. Do not grant unrestricted SM30, debugging or development privileges to operational roles. For SAP GUI shortcuts, create SE93 report transactions with appropriate S_TCODE and program group checks.

## 3. Install the sources

In SE24 or ADT, create public final exception class [ZCX_LEAVE](../abap/classes/zcx_leave.abap) inheriting from CX_STATIC_CHECK, then [ZCL_LEAVE_MANAGER](../abap/classes/zcl_leave_manager.abap). Use the global class source editor and replace the generated class skeleton with each entire source. Put [the test class](../abap/tests/leave_validation_tests.abap) in the manager's **Test Classes** include. Activate both classes. Verify DATE_CHECK_PLAUSIBILITY, F4IF_INT_TABLE_VALUE_REQUEST and NUMBER_GET_NEXT signatures on this release.

Use SE38 to create four executable type 1 programs matching the filenames in [reports](../abap/reports). Paste each source and activate. In **Text elements → Selection texts**, maintain these labels and activate the texts.

| Report | Selection text assignments |
|---|---|
| ZAPPLY_LEAVE | P_EMP Employee ID, P_TYPE Leave type, P_START Start date, P_END End date, P_REASON Reason |
| ZAPPROVE_LEAVE | P_MGR Approver ID, P_LIST List pending, P_APPR Approve, P_REJ Reject, P_REQ Request ID, P_NOTE Manager remarks |
| ZEMPLOYEE_LEAVE_REPORT | S_EMP Employee ID, S_DEPT Department, S_TYPE Leave type, S_STATUS Status, P_FROM From date, P_TO To date |
| ZLEAVE_SEED_DATA | P_DEV Confirm development seed, P_CLIENT Current client |

Run syntax checks, extended program checks and ATC for the package. Resolve release-specific findings before execution.

## 4. Exercise the workflow

1. Run ABAP Unit for ZCL_LEAVE_MANAGER. The six date tests require no table rows.
2. Optional seed only in a designated non-production sandbox. ZLEAVE_SEED_DATA requires a non-000 client with T000 role C or T, matching P_CLIENT, checked P_DEV and ZLV_SEED. Permit this authorization only in the intended client. It refuses to write if any custom table contains rows. Keep other maintenance idle. Its expected fresh counts are 5 approvers, 4 types, 25 employees and 75 requests. Re-run to check the no-change guard. Alternatively create the three master sets manually in SM30.
3. As the test applicant use ZAPPLY_LEAVE for E00101, choose CASL with F4 and use two days about 40 days ahead. Save the generated ten-digit ID including zeros. Repeat with the same dates to check overlap.
4. As the authorized M00001 user run ZAPPROVE_LEAVE in List mode. Return with F3, select Approve or Reject, enter that ID and remarks and execute. Confirm the row disappears from pending. Repeat to check the stale-write guard. Test the wrong manager too.
5. Use ZEMPLOYEE_LEAVE_REPORT as HR with employee and date filters. Verify counts, sorting, filtering and the spreadsheet export functions available on the installed SAP GUI. Follow the [test matrix](test-cases.md) for negative and parallel tests.

## 5. Optional abapGit round trip

After activation and verification, create a separate offline or online abapGit repository for the development package. Serialize the active package, including DDIC metadata, class pools, reports and supported generated objects. Review its object list and ignored files. Keep that export in a separate source tree or repository and verify it in another sandbox. This hand-authored tree is not an importable abapGit serialization. Maintain number intervals, user mappings, generated maintenance objects and client data according to system policy. Never commit user credentials or real personnel data.
