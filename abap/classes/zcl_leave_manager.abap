CLASS zcl_leave_manager DEFINITION PUBLIC FINAL CREATE PRIVATE.
  PUBLIC SECTION.
    TYPES ty_emp_range TYPE RANGE OF zemployee-emp_id.
    TYPES ty_dept_range TYPE RANGE OF zemployee-department.
    TYPES ty_type_range TYPE RANGE OF zleave_type-type_id.
    TYPES ty_status_range TYPE RANGE OF zleave_req-status.
    TYPES:
      BEGIN OF ty_line,
        request_id    TYPE zleave_req-request_id,
        emp_id        TYPE zemployee-emp_id,
        emp_name      TYPE zemployee-emp_name,
        department    TYPE zemployee-department,
        type_name     TYPE zleave_type-type_name,
        start_date    TYPE zleave_req-start_date,
        end_date      TYPE zleave_req-end_date,
        total_days    TYPE zleave_req-total_days,
        approver_name TYPE zapprover-approver_name,
        status        TYPE zleave_req-status,
        reason        TYPE zleave_req-reason,
      END OF ty_line,
      ty_rows TYPE STANDARD TABLE OF ty_line WITH EMPTY KEY.

    CLASS-METHODS get_leave_data
      IMPORTING it_emp    TYPE ty_emp_range OPTIONAL
                it_dept   TYPE ty_dept_range OPTIONAL
                it_type   TYPE ty_type_range OPTIONAL
                it_status TYPE ty_status_range OPTIONAL
                iv_from   TYPE d DEFAULT '00010101'
                iv_to     TYPE d DEFAULT '99991231'
      RETURNING VALUE(rt_rows) TYPE ty_rows
      RAISING zcx_leave.
    CLASS-METHODS get_pending
      IMPORTING iv_approver TYPE zapprover-approver_id
      RETURNING VALUE(rt_rows) TYPE ty_rows
      RAISING zcx_leave.
    CLASS-METHODS validate_employee
      IMPORTING iv_emp TYPE zemployee-emp_id
      RETURNING VALUE(rs_emp) TYPE zemployee
      RAISING zcx_leave.
    CLASS-METHODS validate_dates
      IMPORTING iv_start TYPE d iv_end TYPE d
      RAISING zcx_leave.
    CLASS-METHODS calculate_days
      IMPORTING iv_start TYPE d iv_end TYPE d
      RETURNING VALUE(rv_days) TYPE i
      RAISING zcx_leave.
    CLASS-METHODS check_overlap
      IMPORTING iv_emp TYPE zemployee-emp_id iv_start TYPE d iv_end TYPE d
      RETURNING VALUE(rv_overlap) TYPE abap_bool
      RAISING zcx_leave.
    CLASS-METHODS apply_leave
      IMPORTING iv_emp    TYPE zemployee-emp_id
                iv_type   TYPE zleave_type-type_id
                iv_start  TYPE d
                iv_end    TYPE d
                iv_reason TYPE zleave_req-reason
      RETURNING VALUE(rv_id) TYPE zleave_req-request_id
      RAISING zcx_leave.
    CLASS-METHODS approve_leave
      IMPORTING iv_request  TYPE zleave_req-request_id
                iv_approver TYPE zapprover-approver_id
                iv_remarks  TYPE zleave_req-remarks OPTIONAL
      RAISING zcx_leave.
    CLASS-METHODS reject_leave
      IMPORTING iv_request  TYPE zleave_req-request_id
                iv_approver TYPE zapprover-approver_id
                iv_remarks  TYPE zleave_req-remarks OPTIONAL
      RAISING zcx_leave.
    CLASS-METHODS display_alv
      IMPORTING it_rows TYPE ty_rows
      RAISING zcx_leave.
  PRIVATE SECTION.
    CLASS-METHODS check_applicant
      IMPORTING iv_emp TYPE zemployee-emp_id
      RAISING zcx_leave.
    CLASS-METHODS check_manager
      IMPORTING iv_approver TYPE zapprover-approver_id
      RAISING zcx_leave.
    CLASS-METHODS release_employee
      IMPORTING iv_emp TYPE zemployee-emp_id.
    CLASS-METHODS decide
      IMPORTING iv_request  TYPE zleave_req-request_id
                iv_approver TYPE zapprover-approver_id
                iv_status   TYPE zleave_req-status
                iv_remarks  TYPE zleave_req-remarks
      RAISING zcx_leave.
ENDCLASS.

CLASS zcl_leave_manager IMPLEMENTATION.
  METHOD get_leave_data.
    AUTHORITY-CHECK OBJECT 'ZLV_REPORT' ID 'ACTVT' FIELD '03'.
    IF sy-subrc <> 0.
      RAISE EXCEPTION TYPE zcx_leave EXPORTING iv_detail = `Report access denied.`.
    ENDIF.
    validate_dates( iv_start = iv_from iv_end = iv_to ).
    " An empty selection range means no restriction on that column.
    SELECT request_id, emp_id, emp_name, department, type_name,
           start_date, end_date, total_days, approver_name, status, reason
      FROM zv_leave
      WHERE emp_id IN @it_emp AND department IN @it_dept
        AND type_id IN @it_type AND status IN @it_status
        AND start_date <= @iv_to AND end_date >= @iv_from
      INTO TABLE @rt_rows.
  ENDMETHOD.

  METHOD get_pending.
    check_manager( iv_approver ).
    SELECT request_id, emp_id, emp_name, department, type_name,
           start_date, end_date, total_days, approver_name, status, reason
      FROM zv_leave
      WHERE approver_id = @iv_approver AND status = 'P'
      INTO TABLE @rt_rows.
  ENDMETHOD.

  METHOD check_applicant.
    IF iv_emp IS INITIAL.
      RAISE EXCEPTION TYPE zcx_leave EXPORTING iv_detail = `Employee ID required.`.
    ENDIF.
    AUTHORITY-CHECK OBJECT 'ZLV_APPLY'
      ID 'ACTVT' FIELD '01' ID 'ZLV_EMP' FIELD iv_emp.
    IF sy-subrc <> 0.
      RAISE EXCEPTION TYPE zcx_leave EXPORTING iv_detail = `Applicant access denied.`.
    ENDIF.
  ENDMETHOD.

  METHOD check_manager.
    IF iv_approver IS INITIAL.
      RAISE EXCEPTION TYPE zcx_leave EXPORTING iv_detail = `Manager ID required.`.
    ENDIF.
    " PFCG assigns specific approver IDs to the current SAP user.
    AUTHORITY-CHECK OBJECT 'ZLV_APPR'
      ID 'ACTVT' FIELD '02' ID 'ZLV_APR' FIELD iv_approver.
    IF sy-subrc <> 0.
      RAISE EXCEPTION TYPE zcx_leave EXPORTING iv_detail = `Manager access denied.`.
    ENDIF.
    SELECT SINGLE approver_id FROM zapprover
      WHERE approver_id = @iv_approver INTO @DATA(lv_manager).
    IF sy-subrc <> 0.
      RAISE EXCEPTION TYPE zcx_leave EXPORTING iv_detail = `Unknown manager.`.
    ENDIF.
  ENDMETHOD.

  METHOD validate_employee.
    check_applicant( iv_emp ).
    SELECT SINGLE emp_id, approver_id, join_date FROM zemployee
      WHERE emp_id = @iv_emp INTO CORRESPONDING FIELDS OF @rs_emp.
    IF sy-subrc <> 0 OR rs_emp-approver_id IS INITIAL OR rs_emp-join_date IS INITIAL.
      RAISE EXCEPTION TYPE zcx_leave
        EXPORTING iv_detail = `Employee missing or master data incomplete.`.
    ENDIF.
    SELECT SINGLE approver_id FROM zapprover
      WHERE approver_id = @rs_emp-approver_id INTO @DATA(lv_id).
    IF sy-subrc <> 0.
      RAISE EXCEPTION TYPE zcx_leave
        EXPORTING iv_detail = `Employee has no valid approver.`.
    ENDIF.
  ENDMETHOD.

  METHOD validate_dates.
    CALL FUNCTION 'DATE_CHECK_PLAUSIBILITY'
      EXPORTING date = iv_start
      EXCEPTIONS plausibility_check_failed = 1 OTHERS = 2.
    IF sy-subrc <> 0 OR iv_start IS INITIAL.
      RAISE EXCEPTION TYPE zcx_leave EXPORTING iv_detail = `Invalid start date.`.
    ENDIF.
    CALL FUNCTION 'DATE_CHECK_PLAUSIBILITY'
      EXPORTING date = iv_end
      EXCEPTIONS plausibility_check_failed = 1 OTHERS = 2.
    IF sy-subrc <> 0 OR iv_end IS INITIAL OR iv_end < iv_start.
      RAISE EXCEPTION TYPE zcx_leave EXPORTING iv_detail = `Invalid end date or date order.`.
    ENDIF.
  ENDMETHOD.

  METHOD calculate_days.
    validate_dates( iv_start = iv_start iv_end = iv_end ).
    rv_days = iv_end - iv_start + 1.
  ENDMETHOD.

  METHOD check_overlap.
    check_applicant( iv_emp ).
    validate_dates( iv_start = iv_start iv_end = iv_end ).
    SELECT SINGLE request_id FROM zleave_req
      WHERE emp_id = @iv_emp AND status IN ( 'P', 'A' )
        AND start_date <= @iv_end AND end_date >= @iv_start
      INTO @DATA(lv_existing).
    rv_overlap = xsdbool( sy-subrc = 0 ).
  ENDMETHOD.

  METHOD release_employee.
    CALL FUNCTION 'DEQUEUE_EZLV_EMP'
      EXPORTING mandt = sy-mandt emp_id = iv_emp _scope = '1' _synchron = 'X'.
  ENDMETHOD.

  METHOD apply_leave.
    DATA lv_number TYPE n LENGTH 10.
    check_applicant( iv_emp ).
    IF iv_reason IS INITIAL OR iv_type IS INITIAL.
      RAISE EXCEPTION TYPE zcx_leave EXPORTING iv_detail = `Type and reason required.`.
    ENDIF.
    DATA(lv_days) = calculate_days( iv_start = iv_start iv_end = iv_end ).

    " Different request numbers can still overlap. Serialize by employee.
    CALL FUNCTION 'ENQUEUE_EZLV_EMP'
      EXPORTING mandt = sy-mandt emp_id = iv_emp _scope = '1'
      EXCEPTIONS foreign_lock = 1 system_failure = 2 OTHERS = 3.
    IF sy-subrc <> 0.
      RAISE EXCEPTION TYPE zcx_leave EXPORTING iv_detail = `Employee busy. Retry later.`.
    ENDIF.
    TRY.
        DATA(ls_emp) = validate_employee( iv_emp ).
        IF iv_start < ls_emp-join_date.
          RAISE EXCEPTION TYPE zcx_leave EXPORTING iv_detail = `Leave precedes joining date.`.
        ENDIF.
        SELECT SINGLE max_days FROM zleave_type
          WHERE type_id = @iv_type INTO @DATA(lv_max).
        IF sy-subrc <> 0 OR lv_days > lv_max.
          RAISE EXCEPTION TYPE zcx_leave EXPORTING iv_detail = `Unknown type or duration above limit.`.
        ENDIF.
        IF check_overlap( iv_emp = iv_emp iv_start = iv_start iv_end = iv_end ) = abap_true.
          RAISE EXCEPTION TYPE zcx_leave EXPORTING iv_detail = `An active request overlaps these dates.`.
        ENDIF.
        CALL FUNCTION 'NUMBER_GET_NEXT'
          EXPORTING nr_range_nr = '01' object = 'ZLV_REQ'
          IMPORTING number = lv_number
          EXCEPTIONS interval_not_found = 1 number_range_not_intern = 2
                     object_not_found = 3 interval_overflow = 4 OTHERS = 5.
        IF sy-subrc <> 0 OR lv_number IS INITIAL.
          RAISE EXCEPTION TYPE zcx_leave EXPORTING iv_detail = `Check number range ZLV_REQ interval 01.`.
        ENDIF.
        rv_id = lv_number.
        DATA(ls_request) = VALUE zleave_req(
          mandt = sy-mandt request_id = rv_id emp_id = iv_emp type_id = iv_type
          start_date = iv_start end_date = iv_end total_days = lv_days
          reason = iv_reason approver_id = ls_emp-approver_id status = 'P'
          created_on = sy-datum updated_on = sy-datum ).
        INSERT zleave_req FROM @ls_request.
        IF sy-subrc <> 0.
          RAISE EXCEPTION TYPE zcx_leave EXPORTING iv_detail = `Request ID already exists.`.
        ENDIF.
        COMMIT WORK AND WAIT.
      CATCH zcx_leave INTO DATA(lx_validation).
        ROLLBACK WORK.
        release_employee( iv_emp ).
        RAISE EXCEPTION lx_validation.
      CATCH cx_root INTO DATA(lx_failure).
        ROLLBACK WORK.
        release_employee( iv_emp ).
        RAISE EXCEPTION TYPE zcx_leave EXPORTING iv_detail = lx_failure->get_text( ).
    ENDTRY.
    release_employee( iv_emp ).
  ENDMETHOD.

  METHOD approve_leave.
    decide( iv_request = iv_request iv_approver = iv_approver
            iv_status = 'A' iv_remarks = iv_remarks ).
  ENDMETHOD.

  METHOD reject_leave.
    decide( iv_request = iv_request iv_approver = iv_approver
            iv_status = 'R' iv_remarks = iv_remarks ).
  ENDMETHOD.

  METHOD decide.
    check_manager( iv_approver ).
    IF iv_request IS INITIAL OR ( iv_status <> 'A' AND iv_status <> 'R' ).
      RAISE EXCEPTION TYPE zcx_leave EXPORTING iv_detail = `Invalid decision or request ID.`.
    ENDIF.
    TRY.
        " Compare and set in one SQL statement. A stale reviewer changes zero rows.
        UPDATE zleave_req SET status = @iv_status, remarks = @iv_remarks,
                              updated_on = @sy-datum
          WHERE request_id = @iv_request AND approver_id = @iv_approver
            AND status = 'P'.
        IF sy-dbcnt <> 1.
          ROLLBACK WORK.
          RAISE EXCEPTION TYPE zcx_leave
            EXPORTING iv_detail = `No pending request assigned to this manager. Refresh the list.`.
        ENDIF.
        COMMIT WORK AND WAIT.
      CATCH cx_sy_open_sql_db INTO DATA(lx_sql).
        ROLLBACK WORK.
        RAISE EXCEPTION TYPE zcx_leave EXPORTING iv_detail = lx_sql->get_text( ).
    ENDTRY.
  ENDMETHOD.

  METHOD display_alv.
    IF it_rows IS INITIAL.
      MESSAGE 'No requests match the selection.' TYPE 'S'.
      RETURN.
    ENDIF.
    DATA lt_rows TYPE ty_rows.
    DATA lo_alv TYPE REF TO cl_salv_table.
    lt_rows = it_rows.
    TRY.
        cl_salv_table=>factory( IMPORTING r_salv_table = lo_alv
                                CHANGING t_table = lt_rows ).
        lo_alv->get_functions( )->set_all( abap_true ).
        lo_alv->get_columns( )->set_optimize( abap_true ).
        lo_alv->get_sorts( )->add_sort(
          columnname = 'START_DATE' sequence = if_salv_c_sort=>sort_down ).
        lo_alv->display( ).
      CATCH cx_root INTO DATA(lx_alv).
        RAISE EXCEPTION TYPE zcx_leave EXPORTING iv_detail = lx_alv->get_text( ).
    ENDTRY.
  ENDMETHOD.
ENDCLASS.
