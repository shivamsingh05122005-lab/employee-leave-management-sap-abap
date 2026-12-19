# LeaveFlow in Eclipse ADT

[Console class](zcl_leaveflow_ss26.clas.abap) · [12 test methods](zcl_leaveflow_ss26.clas.testclasses.abap)

This short ABAP application runs the leave workflow through the Eclipse ABAP Console interface. The entry point is `IF_OO_ADT_CLASSRUN~MAIN`. The example keeps two fictional employees, their assigned managers, four leave types and request history in internal tables. Every invocation starts fresh. It makes no changes to business data.

## Why there are two ABAP implementations

SAP distinguishes [classic ABAP projects from ABAP Cloud projects](https://help.sap.com/docs/abap-cloud/abap-development-tools-user-guide/abap-projects). The existing [classic reports](../reports) rely on selection screens, SAP GUI, Dictionary configuration, number ranges and an enqueue object. ABAP Cloud projects restrict object types and API access. This class exercises the core rules without those dependencies.

| Concern | Eclipse cloud example | Classic implementation |
|---|---|---|
| Input | A repeatable scenario in MAIN | SAP GUI selection screens |
| Storage | In-memory, one class instance | Four client-dependent DDIC tables |
| Key generation | Append-only counter for one run | SNRO interval 01 |
| Manager | Compare the assigned ID in a demonstration | User authorizations plus a conditional database update |
| Output | ABAP Console messages and a result table | CL_SALV_TABLE |
| Concurrency | Single run, no concurrent writers | Employee lock and a conditional status update |

## Execute in an authorized development system

1. Open the **ABAP** perspective and sign in to a development project with a writable package. Check for an existing object named `ZCL_LEAVEFLOW_SS26` before creating anything. In a shared training system follow its naming convention. If necessary rename the class consistently in both files.
2. Select the package and choose **New → ABAP Class**. Set the description to “LeaveFlow employee leave console”. Use the appropriate development request. Keep the class in the development system.
3. Open the new class and put the [main source](zcl_leaveflow_ss26.clas.abap) in the **Global Class** editor, replacing the new skeleton. Put the [test source](zcl_leaveflow_ss26.clas.testclasses.abap) in the **Test Classes** tab. A local text editor alone cannot activate a repository object.
4. Save, check with Ctrl+F2 and activate with Ctrl+F3. Choose **Run As → ABAP Application (Console)** or F9. Run **ABAP Unit Test** separately with Ctrl+Shift+F10. See [SAP's ADT console tutorial](https://developers.sap.com/tutorials/abap-environment-console-application).

## Expected exercise

| Operation | Expected result |
|---|---|
| Apply for E00101 from today through tomorrow | Pending, two days |
| Apply for the same employee starting on the last day | OVERLAP |
| Approve through M00001 | APPROVED |
| Try to reverse that approval | ALREADY_DECIDED |
| Reject a future E00102 application, then resubmit it | One rejected row and a new pending row |
| Read the final report | Three rows with A, R and P status. One employee on approved leave today. |

## Verification boundary

The ABAP Cloud language check reported no issues in abaplint. The 12 ABAP test methods ran under the open-source transpiler and Open ABAP runtime. The console method produced the three expected rows in that local runtime. These checks do not verify SAP backend activation, released API availability on a specific tenant or a native ABAP Unit run. See the [verification record](../../documentation/test-cases.md).
