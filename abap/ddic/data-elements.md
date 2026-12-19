# Data elements and labels

In SE11 select **Data type**, enter the object name, choose **Create → Data element**, and use the long label as its short description. Under **Data type**, choose **Elementary type → Domain** and assign the activated domain. Copy the four texts below to **Field label**. Allow up to 10, 20, 40 and 55 characters respectively. Save, check and activate each object. MANDT already exists in SAP.

| Element | Domain | Short | Medium | Long | Heading |
|---|---|---|---|---|---|
| ZLV_EMP_ID | ZLD_EMPID | Emp. ID | Employee ID | Employee identifier | Employee ID |
| ZLV_EMP_NAME | ZLD_NAME | Employee | Employee name | Employee full name | Employee name |
| ZLV_DEPARTMENT | ZLD_DEPT | Department | Department | Employee or manager department | Department |
| ZLV_DESIGNATION | ZLD_JOB | Job title | Designation | Employee designation | Job title |
| ZLV_EMAIL | ZLD_EMAIL | Email | Email address | Business email address | Email address |
| ZLV_JOIN_DATE | ZLD_DATE | Joined | Joining date | Employee joining date | Joined on |
| ZLV_APPROVER_ID | ZLD_APRID | Mgr. ID | Approver ID | Assigned approver ID | Manager ID |
| ZLV_APPROVER_NAME | ZLD_NAME | Manager | Approver name | Assigned approver name | Approver |
| ZLV_TYPE_ID | ZLD_TYPEID | Type ID | Leave type ID | Leave category identifier | Type ID |
| ZLV_TYPE_NAME | ZLD_TNAME | Type | Leave type | Leave category name | Leave type |
| ZLV_DESCRIPTION | ZLD_DESC | Details | Description | Leave type description | Description |
| ZLV_MAX_DAYS | ZLD_DAYS | Limit | Maximum days | Maximum days per request | Max days |
| ZLV_REQUEST_ID | ZLD_REQID | Request | Request ID | Leave request identifier | Request ID |
| ZLV_START_DATE | ZLD_DATE | From | Start date | First day of leave | Start date |
| ZLV_END_DATE | ZLD_DATE | To | End date | Last day of leave | End date |
| ZLV_TOTAL_DAYS | ZLD_DAYS | Days | Calendar days | Inclusive calendar days | Total days |
| ZLV_REASON | ZLD_TEXT | Reason | Leave reason | Reason for leave | Reason |
| ZLV_STATUS | ZLD_STATE | Status | Leave status | Leave decision status | Status |
| ZLV_CREATED_ON | ZLD_DATE | Created | Created on | Request creation date | Created on |
| ZLV_UPDATED_ON | ZLD_DATE | Updated | Updated on | Last change date | Updated on |
| ZLV_REMARKS | ZLD_TEXT | Remarks | Manager remarks | Manager decision remarks | Remarks |

Use **Documentation** to record field semantics for F1 help. Explain that START_DATE and END_DATE include both endpoints, MAX_DAYS applies to one new application, APPROVER_ID is copied to the request at submission, and UPDATED_ON records the last decision date or the creation date initially. Use the same element for each foreign key and its check field. This preserves compatible technical attributes and consistent ALV labels.
