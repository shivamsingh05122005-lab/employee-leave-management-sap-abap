REPORT zapply_leave.

PARAMETERS p_emp TYPE zemployee-emp_id OBLIGATORY.
PARAMETERS p_type TYPE zleave_type-type_id OBLIGATORY.
PARAMETERS p_start TYPE zleave_req-start_date OBLIGATORY.
PARAMETERS p_end TYPE zleave_req-end_date OBLIGATORY.
PARAMETERS p_reason TYPE zleave_req-reason LOWER CASE VISIBLE LENGTH 55 OBLIGATORY.

AT SELECTION-SCREEN ON VALUE-REQUEST FOR p_type.
  TRY.
      SELECT type_id, type_name, max_days FROM zleave_type
        ORDER BY type_id INTO TABLE @DATA(lt_types).
      IF lt_types IS INITIAL.
        MESSAGE 'No leave types configured.' TYPE 'I'.
        RETURN.
      ENDIF.
      CALL FUNCTION 'F4IF_INT_TABLE_VALUE_REQUEST'
        EXPORTING retfield = 'TYPE_ID' dynpprog = sy-repid
                  dynpnr = sy-dynnr dynprofield = 'P_TYPE' value_org = 'S'
        TABLES value_tab = lt_types
        EXCEPTIONS parameter_error = 1 no_values_found = 2 OTHERS = 3.
      IF sy-subrc <> 0.
        MESSAGE 'Leave type search help unavailable.' TYPE 'I'.
      ENDIF.
    CATCH cx_sy_open_sql_db INTO DATA(lx_help).
      MESSAGE lx_help->get_text( ) TYPE 'I'.
  ENDTRY.

START-OF-SELECTION.
  TRY.
      DATA(lv_id) = zcl_leave_manager=>apply_leave(
        iv_emp = p_emp iv_type = p_type iv_start = p_start
        iv_end = p_end iv_reason = p_reason ).
      MESSAGE |Request { lv_id } submitted for approval.| TYPE 'S'.
    CATCH zcx_leave INTO DATA(lx_leave).
      MESSAGE lx_leave->detail TYPE 'S' DISPLAY LIKE 'E'.
  ENDTRY.
