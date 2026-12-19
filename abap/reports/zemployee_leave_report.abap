REPORT zemployee_leave_report.

DATA gv_emp TYPE zemployee-emp_id.
DATA gv_dept TYPE zemployee-department.
DATA gv_type TYPE zleave_type-type_id.
DATA gv_stat TYPE zleave_req-status.

SELECT-OPTIONS s_emp FOR gv_emp.
SELECT-OPTIONS s_dept FOR gv_dept.
SELECT-OPTIONS s_type FOR gv_type.
SELECT-OPTIONS s_status FOR gv_stat.
PARAMETERS p_from TYPE d.
PARAMETERS p_to TYPE d.

START-OF-SELECTION.
  TRY.
      " Blank limits are open ends. Include leave that crosses either boundary.
      DATA(lv_from) = COND d( WHEN p_from IS INITIAL THEN '00010101' ELSE p_from ).
      DATA(lv_to) = COND d( WHEN p_to IS INITIAL THEN '99991231' ELSE p_to ).
      DATA(lt_rows) = zcl_leave_manager=>get_leave_data(
        it_emp = s_emp[] it_dept = s_dept[] it_type = s_type[]
        it_status = s_status[] iv_from = lv_from iv_to = lv_to ).
      zcl_leave_manager=>display_alv( lt_rows ).
    CATCH zcx_leave INTO DATA(lx_leave).
      MESSAGE lx_leave->detail TYPE 'S' DISPLAY LIKE 'E'.
    CATCH cx_sy_open_sql_db INTO DATA(lx_sql).
      MESSAGE lx_sql->get_text( ) TYPE 'S' DISPLAY LIKE 'E'.
  ENDTRY.
