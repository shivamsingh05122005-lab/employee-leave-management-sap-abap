# Interview preparation · Employee Leave Management System

## 60-second introduction

“My project is an employee leave management system designed for classic SAP ABAP. It covers employee and approver records, leave applications, manager decisions and consolidated reporting. The design uses four client-dependent transparent tables and a Dictionary view. A reusable ABAP class checks dates, calculates inclusive days and prevents overlapping active leave. It uses an employee-level lock during submission and a conditional database update for decisions, so a second reviewer cannot overwrite a completed approval. The reporting program passes selection ranges to Open SQL and displays the results with object-oriented ALV. I can demonstrate the workflow in a separate JavaScript simulation that saves fictional data locally. The browser tests and static ABAP checks are documented. SAP activation and integration testing remain separate verification steps.”

## Walk through the code

1. Start with the [data model](database-design.md). Trace employee E00101 to manager M00001, then show the stored manager on a request. Explain why it can differ from the employee's current assignment.
2. Open [ZAPPLY_LEAVE](../abap/reports/zapply_leave.abap). Show the type F4 event and the five inputs. Follow [ZCL_LEAVE_MANAGER](../abap/classes/zcl_leave_manager.abap) from APPLY_LEAVE through CHECK_APPLICANT, CALCULATE_DAYS, the lock, master reads, overlap check, internal number allocation and INSERT.
3. Demonstrate the inclusive rule using 28 February to 1 March 2028. Show the three-day result in [the unit test pattern](../abap/tests/leave_validation_tests.abap). Try a second application touching the last day in the browser.
4. Open [ZAPPROVE_LEAVE](../abap/reports/zapprove_leave.abap). Show the list default and two decision radio buttons. Trace CHECK_MANAGER and DECIDE. Explain why a stale list is safe only if the write repeats the relevant conditions.
5. Open [ZEMPLOYEE_LEAVE_REPORT](../abap/reports/zemployee_leave_report.abap) and [ZV_LEAVE](../abap/ddic/database-view.md). Trace the filters into the SELECT and the returned internal table into DISPLAY_ALV.
6. Finish with the [test matrix](test-cases.md). Use browser screenshots only as evidence of the simulation. Describe what the SAP sandbox tests would establish.

## 40 project questions

### Dictionary and data modeling

[Table definitions](../abap/ddic/transparent-tables.md) · [Domains](../abap/ddic/domains.md) · [Elements](../abap/ddic/data-elements.md) · [Foreign keys](../abap/ddic/foreign-keys.md)

#### 1. What problem does the project solve?

**English**  
It replaces scattered leave records with one request per absence and an explicit decision state. The assigned manager sees pending work while HR can report across employees.

**Hinglish**  
Agar requests email aur sheets mein alag-alag hain, toh latest decision track karna mushkil hai. ZLEAVE_REQ ki ek row mein dates, manager, status aur remarks milte hain. HR isi data ko filter karke report dekh sakta hai.

#### 2. How does a domain differ from a data element?

**English**  
A domain defines the technical value space. A data element gives a field business meaning, documentation and labels. ZLV_START_DATE and ZLV_END_DATE share ZLD_DATE.

**Hinglish**  
ZLD_DATE dono fields ko DATS format deta hai. Screen par ek field ka label Start date hai aur doosri ka End date. Ye alag meaning aur F1 help data elements se aati hai.

#### 3. Why use transparent tables?

**English**  
An activated transparent table persists rows in a corresponding database table that Open SQL can read and write. The project needs durable master records and decisions across sessions.

**Hinglish**  
Internal table program ke runtime tak rehti hai. Employee master ko agle login par bhi chahiye, isliye ZEMPLOYEE transparent table hai. SE11 mein activate karne par database object banta hai.

#### 4. What makes a request unique?

**English**  
The composite primary key is MANDT and REQUEST_ID. It prevents a duplicate key in a client. Separate overlap validation protects an employee's dates.

**Hinglish**  
Ek client mein same request number do baar insert nahi ho sakta. Lekin do alag numbers ke saath same leave dates aa sakti hain. Isliye primary key ke saath CHECK_OVERLAP bhi zaroori hai.

#### 5. How do foreign keys and check tables help?

**English**  
ZLEAVE_REQ uses the same client and employee ID as ZEMPLOYEE. The relationship supports screen checks and input help. Application code must still validate direct writes.

**Hinglish**  
SE11 mein MANDT aur EMP_ID dono map karte hain. Standard input check unknown employee rok sakta hai, lekin direct Open SQL write ke liye class dobara employee verify karti hai.

#### 6. Why put MANDT first?

**English**  
It identifies the client for client-dependent tables and the view. Standard Open SQL handles the current client implicitly. Explicit client equality also belongs in the DDIC joins.

**Hinglish**  
Maan lo do clients mein E00101 hai. Sirf business ID par view join karna galat employee dikha sakta hai. Har join mein client pair aur view mein first field MANDT rakhte hain.

#### 7. Which data is master, configuration or transactional?

**English**  
ZEMPLOYEE and ZAPPROVER describe people. ZLEAVE_TYPE configures the categories and maximum duration. ZLEAVE_REQ records individual business events.

**Hinglish**  
Employee ka naam har request ke saath repeat karne ki zaroorat nahi hai. Category ki limit configuration mein ek jagah hai. Har nayi leave application alag transaction row banati hai.

#### 8. Why store a manager ID on both employee and request?

**English**  
The employee points to the current manager. The request captures the manager assigned at submission. A transfer should not silently reroute an existing pending item.

**Hinglish**  
Aaj employee IT mein hai aur kal Finance mein transfer hota hai. Purani request ka manager usi request se read hoga. Report mein department current master se aata hai, isliye historical department ka snapshot alag enhancement hoga.

#### 9. How are status values controlled?

**English**  
ZLD_STATE defines P, A and R. APPLY_LEAVE sets P. The public approval methods supply A or R to the private DECIDE method, which updates only pending rows.

**Hinglish**  
Domain screen ke liye valid codes deta hai. P se A ya R ka transition class enforce karti hai. Sirf fixed values define karne se approved request ko dobara change karna automatically band nahi hota.

#### 10. Why store TOTAL_DAYS if it can be calculated?

**English**  
It makes the accepted duration available to reports and records the submission calculation. The trade-off is consistency, so only the class should derive the value from the dates.

**Hinglish**  
User days manually enter nahi karta. Class dates se days calculate karke save karti hai. Agar koi direct table edit kare, dates aur days mismatch ho sakte hain. Reconciliation mein formula dobara check karenge.

### Maintenance and SQL

[TMG guide](../abap/ddic/tmg-configuration.md) · [View joins](../abap/ddic/database-view.md) · [Application report](../abap/reports/zapply_leave.abap) · [Seed report](../abap/reports/zleave_seed_data.abap)

#### 11. What is the Table Maintenance Generator?

**English**  
TMG generates maintenance screens and function group logic for authorized maintenance. The plan uses SE11 or SE54 to generate dialogs and SM30 to operate them.

**Hinglish**  
Chhote master tables ke liye har baar custom CRUD report likhna zaroori nahi hai. SE54 mein group aur screen choose karte hain, phir authorized admin SM30 se entries maintain karta hai.

#### 12. When would you choose one-step or two-step maintenance?

**English**  
One-step maintenance edits compact rows directly in an overview. Two-step maintenance opens a separate detail screen. The proposed employee dialog uses the second approach.

**Hinglish**  
Leave type mein code aur maximum days ek overview mein fit ho jaate hain. Employee ke long email aur designation ke liye overview se detail screen kholna zyada convenient hai.

#### 13. Why exclude requests from editable SM30?

**English**  
A generic update could bypass the manager authorization, pending-state guard, overlap validation and change-date rules. Decisions must pass through the class.

**Hinglish**  
SM30 mein agar koi status direct A kar de toh assigned manager ki check skip ho sakti hai. Isliye request table editable nahi rakhi aur master permissions ko bhi groups se restrict kiya.

#### 14. What does the database view contribute?

**English**  
ZV_LEAVE exposes a single joined projection of the four tables. The reporting methods reuse it and select only the columns needed by SALV.

**Hinglish**  
Report mein employee, leave type aur manager ke naam chahiye. Har row ke liye teen SELECT chalane ki jagah view joins define karta hai. Type ID aur manager ID filters ke liye bhi available hain.

#### 15. How does an inner join differ from a left outer join here?

**English**  
The classic view omits requests with missing parents. A left join to the manager table preserves a request with an absent manager, which helps diagnose orphan records.

**Hinglish**  
Agar M00001 master se missing ho, inner join uski request ko report se hata dega. Diagnostic query mein LEFT OUTER JOIN se request bachegi aur manager naam initial milega. Right table ka restrictive WHERE filter avoid karna hoga.

#### 16. How are delivery class and data class different?

**English**  
Delivery class describes data delivery and transport behavior. Data class guides technical storage classification. The leave type table uses C and APPL2 while the request table uses A and APPL1.

**Hinglish**  
Delivery class se customizing aur application rows ka lifecycle samajh aata hai. Technical settings ki data class batati hai ki data kis category ka hai. Dono fields ka purpose alag hai.

#### 17. What belongs on the selection screen?

**English**  
ZAPPLY_LEAVE collects five single parameters. The reporting program uses SELECT-OPTIONS for employee, department, type and status, plus optional date limits.

**Hinglish**  
Single application mein ek employee chahiye. Report mein multiple employees aur exclusions bhi ho sakte hain, isliye selection tables useful hain. Dates ke liye do limits se interval intersection express kiya hai.

#### 18. How does the F4 help work?

**English**  
The value-request event selects type IDs, names and limits. F4IF_INT_TABLE_VALUE_REQUEST uses TYPE_ID as the return field and fills P_TYPE. Submission validates the selected ID again.

**Hinglish**  
User F4 dabata hai toh current categories aur limits ki list aati hai. Name dekhkar select kar sakta hai lekin field mein code jaata hai. Agar code manually type kiya ho tab bhi class configured value check karti hai.

#### 19. Why use Open SQL and host variables?

**English**  
Open SQL supports typed access to DDIC objects. In GET_LEAVE_DATA, the @ marker distinguishes ABAP host variables such as it_emp from database columns.

**Hinglish**  
WHERE emp_id IN @it_emp mein left side database field hai aur right side ABAP range. User input se SQL string jodne ki zaroorat nahi padti. Query ka intent bhi readable rehta hai.

#### 20. What is the difference between an internal table and a work area?

**English**  
An internal table holds many rows in memory. A work area represents one row. ZLEAVE_SEED_DATA builds lt_employees by appending the ls_emp work area.

**Hinglish**  
lt_employees ko temporary list samjho aur ls_emp ko ek employee ka structure. Loop mein ek row banakar APPEND hota hai. Baad mein poori list ek saath database mein insert hoti hai.

### ABAP logic and concurrency

[Manager class](../abap/classes/zcl_leave_manager.abap) · [Manager report](../abap/reports/zapprove_leave.abap) · [Lock and role setup](sap-setup-guide.md)

#### 21. Why use a standard internal table with an empty key?

**English**  
The report consumes a sequential list of projected rows. It does not use table-key lookup. A sorted or hashed table would suit frequent ordered or exact key access respectively.

**Hinglish**  
ALV ke liye result list pass karni hai aur default key par depend nahi karna. Agar baar-baar EMP_ID se lookup chahiye hota toh unique hashed table consider karte. Range processing mein sorted table useful ho sakti hai.

#### 22. How does the class demonstrate encapsulation?

**English**  
Reports call public business operations. The private DECIDE method centralizes the update and manager check. The class uses static methods because no per-user instance state is required.

**Hinglish**  
Report ko UPDATE ki technical details nahi pata honi chahiye. Approve aur reject methods fixed status bhejti hain. Common private method mein validation rakhne se dono paths consistent rehte hain.

#### 23. How are invalid dates and inclusivity handled?

**English**  
VALIDATE_DATES calls DATE_CHECK_PLAUSIBILITY for both inputs and rejects initial values or reverse order. CALCULATE_DAYS subtracts the dates and adds one.

**Hinglish**  
Same date ko subtract karenge toh zero aayega, lekin business rule ke hisaab se woh ek day hai. Isliye plus one karte hain. Leap day ke example mein 28 Feb se 1 March 2024 tak teen din hote hain.

#### 24. How is a type limit applied?

**English**  
APPLY_LEAVE reads MAX_DAYS by TYPE_ID and rejects missing configuration or excessive duration. This project applies that limit per request. Annual balances would need additional data.

**Hinglish**  
CASL ki limit seven hai toh eight-day request reject hogi. Do separate non-overlapping requests ka yearly total yeh rule check nahi karta. Uske liye entitlement aur consumption records chahiye.

#### 25. What is the overlap formula?

**English**  
For the same employee, an existing P or A row conflicts if its start is on or before the proposed end and its end is on or after the proposed start. SELECT SINGLE needs only one matching ID.

**Hinglish**  
Existing leave 10 se 12 hai. Nayi leave 12 se 14 tak ho toh 12 common hai, isliye conflict hai. Agar 13 se start ho toh allowed hai. Rejected row dates block nahi karti.

#### 26. Why is an employee lock needed?

**English**  
Two sessions can both see an empty overlap query before either inserts. EZLV_EMP serializes cooperating submissions for the same client and employee while leaving other employees independent.

**Hinglish**  
Request number alag hone par bhi dono sessions same dates insert kar sakte hain. Isliye employee ko pehle enqueue karte hain, phir overlap check aur insert hota hai. Busy user ko retry message milta hai.

#### 27. How are request numbers generated?

**English**  
NUMBER_GET_NEXT obtains the next internal value from ZLV_REQ interval 01. The numeric ten-character value goes into the CHAR key. Buffered or rolled-back allocations may leave gaps.

**Hinglish**  
MAX plus one concurrent requests mein duplicate number de sakta hai. SNRO interval se allocation centralize hota hai. Number skip hona possible hai, isliye total requests count karne ke liye highest ID use nahi karenge.

#### 28. What is the transaction boundary?

**English**  
APPLY_LEAVE commits a successful direct insert and rolls back handled failures. It explicitly releases its dialog-owned lock. DECIDE commits only a single successful transition.

**Hinglish**  
Class ke write methods apna LUW finish karte hain. Agar caller ke aur pending changes honge toh same commit unko bhi affect kar sakta hai. Isliye in methods ko isolated report action mein use karte hain.

#### 29. How is the logged-in user connected to a manager?

**English**  
PFCG supplies the permitted ZLV_APR field values for ZLV_APPR. CHECK_MANAGER uses AUTHORITY-CHECK for the current SAP user, then confirms the manager exists.

**Hinglish**  
Screen par M00001 type karna permission nahi deta. Current user ki role authorization mein woh ID aur activity 02 honi chahiye. Wildcard dene se scope unnecessarily broad ho jayega.

#### 30. How do you prevent duplicate approvals?

**English**  
DECIDE issues one UPDATE matching request ID, assigned approver and P status. If another reviewer already changed the row, SY-DBCNT is zero and the method raises ZCX_LEAVE.

**Hinglish**  
Do managers ya sessions purani pending list dekh sakte hain. Pehla update P ko A kar deta hai. Doosre update ki WHERE condition ab match nahi karegi. Pehla decision aur remarks preserve rahenge.

### Reporting, testing and deployment

[Checked exception](../abap/classes/zcx_leave.abap) · [ALV report](../abap/reports/zemployee_leave_report.abap) · [Unit tests](../abap/tests/leave_validation_tests.abap) · [Chrome tests](../tests/chrome.cjs)

#### 31. How is exception handling structured?

**English**  
ZCX_LEAVE inherits from CX_STATIC_CHECK and carries detail text. The reports handle expected business failures. The write path also cleans up on technical exceptions.

**Hinglish**  
Wrong dates ko business error ke roop mein raise karte hain. Database failure alag technical problem hai. Lock lene ke baad error aaye toh rollback aur dequeue hona chahiye, phir report user ko message dikhati hai.

#### 32. How do the date filters include a leave spanning two months?

**English**  
The query requires start_date to be no later than the report end and end_date no earlier than the report start. Blank limits become open-ended boundary dates.

**Hinglish**  
Leave 29 April se 3 May tak hai. Sirf start date May mein search karenge toh row miss hogi. Intersection rule use karne se May report mein bhi woh leave aa jaati hai.

#### 33. What does object-oriented ALV do?

**English**  
DISPLAY_ALV passes a local result table to CL_SALV_TABLE=>FACTORY. It enables available functions, optimizes columns and sorts by start date descending before display.

**Hinglish**  
Factory se ALV object milta hai. Us object ke functions aur sorts configure karte hain. User filter ya supported export choose kar sakta hai. Actual options SAP GUI par verify karne padenge.

#### 34. How are empty results handled?

**English**  
DISPLAY_ALV checks whether the supplied table is initial and returns an informational message. The browser shows an empty state and disables report export and print.

**Hinglish**  
Filter lagane ke baad zero rows aana normal condition hai. SAP mein blank grid kholne ke bajay message aata hai. Browser mein clear filters se records wapas dekh sakte hain.

#### 35. How would you investigate a slow report?

**English**  
Capture a representative ST05 SQL trace and profile the ABAP work with SAT. Compare selected row counts, database filters and execution plans before proposing indexes or a mandatory date window.

**Hinglish**  
Pehle dekhna hai time database mein lag raha hai ya ALV rendering mein. Large result ko chhoti date range se compare karenge. EMP_ID aur STATUS wale index ka effect measure karke hi deploy karenge.

#### 36. How would you debug a missing pending request?

**English**  
Verify the client, request status and stored manager. Check SU53 after a denial. Break in GET_PENDING, inspect the SELECT result and compare the base row with the inner view.

**Hinglish**  
Agar base row P hai phir bhi list mein nahi dikh rahi, manager mapping aur parent records check karenge. Missing type ya manager se inner join row drop kar sakta hai. Breakpoint par selection aur result compare karna helpful hai.

#### 37. How is the seed safe to repeat?

**English**  
The program requires a sandbox role, explicit confirmation and matching client. It stops if any target table already has rows. A fresh run uses insert-only batches and rolls back on failure.

**Hinglish**  
Existing employee records ko sample values se update nahi karna hai. Isliye partial data mila toh bhi program rukta hai. Fresh empty client mein hi sample set insert hota hai. Doosri run mein data unchanged rehna chahiye.

#### 38. What do the automated tests cover?

**English**  
The ABAP Unit source covers same-day, leap year, year boundary, reversed, impossible and initial dates. The Chrome suite exercises the separate browser workflow. SAP execution is pending.

**Hinglish**  
Browser mein approval pass hone se SAP authorization prove nahi hoti. ABAP Unit ke date tests SAP mein chalane honge. Lock aur approval race ke liye do sessions se integration test karenge.

#### 39. How does the browser simulation differ from SAP?

**English**  
The demo runs vanilla JavaScript and stores fictional records in LocalStorage. Its role selector changes visible controls. SAP requires actual user authorizations, activated DDIC objects and database transactions.

**Hinglish**  
Browser mein HR select karna sirf demonstration hai. Local data ko user change kar sakta hai aur SAP se koi connection nahi hai. Production mein trusted identity aur server-side checks mandatory honge.

#### 40. What would you improve before production?

**English**  
Prioritize immutable decision history, restricted master maintenance, per-year entitlements, retention controls and monitored authorization tests. Introduce a service boundary before connecting a real web client.

**Hinglish**  
Abhi current status aur latest remarks stored hain. Audit ke liye separate history mein old status, new status, actor aur timestamp chahiye. Balance calculation aur approval ko ek consistent transaction mein design karna hoga.
