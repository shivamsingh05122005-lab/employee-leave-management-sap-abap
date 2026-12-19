REPORT zapprove_leave.

PARAMETERS p_mgr TYPE zapprover-approver_id OBLIGATORY.
PARAMETERS p_list RADIOBUTTON GROUP act DEFAULT 'X'.
PARAMETERS p_appr RADIOBUTTON GROUP act.
PARAMETERS p_rej RADIOBUTTON GROUP act.
PARAMETERS p_req TYPE zleave_req-request_id.
PARAMETERS p_note TYPE zleave_req-remarks LOWER CASE VISIBLE LENGTH 55.

AT SELECTION-SCREEN.
  IF p_list IS INITIAL AND p_req IS INITIAL.
    MESSAGE 'Select a pending request by entering its ID.' TYPE 'E'.
  ENDIF.

START-OF-SELECTION.
  TRY.
      IF p_list = abap_true.
        DATA(lt_rows) = zcl_leave_manager=>get_pending( p_mgr ).
        zcl_leave_manager=>display_alv( lt_rows ).
      ELSEIF p_appr = abap_true.
        zcl_leave_manager=>approve_leave(
          iv_request = p_req iv_approver = p_mgr iv_remarks = p_note ).
        MESSAGE |Request { p_req } approved.| TYPE 'S'.
      ELSEIF p_rej = abap_true.
        zcl_leave_manager=>reject_leave(
          iv_request = p_req iv_approver = p_mgr iv_remarks = p_note ).
        MESSAGE |Request { p_req } rejected.| TYPE 'S'.
      ENDIF.
    CATCH zcx_leave INTO DATA(lx_leave).
      MESSAGE lx_leave->detail TYPE 'S' DISPLAY LIKE 'E'.
    CATCH cx_sy_open_sql_db INTO DATA(lx_sql).
      MESSAGE lx_sql->get_text( ) TYPE 'S' DISPLAY LIKE 'E'.
  ENDTRY.
