" LeaveFlow | Shivam Singh | ABAP Cloud console application (ADT F9)
" Each instance owns its scenario data. No writes to shared SAP tables.
CLASS zcl_leaveflow_ss26 DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    INTERFACES if_oo_adt_classrun.
    TYPES:
      BEGIN OF ty_request,
        request_id TYPE i,
        employee   TYPE string,
        name       TYPE string,
        department TYPE string,
        manager    TYPE string,
        leave_type TYPE string,
        start_date TYPE d,
        end_date   TYPE d,
        days       TYPE i,
        reason     TYPE string,
        status     TYPE c LENGTH 1,
        remarks    TYPE string,
      END OF ty_request,
      ty_requests TYPE STANDARD TABLE OF ty_request WITH EMPTY KEY,
      BEGIN OF ty_result,
        request_id TYPE i,
        code       TYPE string,
      END OF ty_result.
    METHODS constructor.
    METHODS apply_leave
      IMPORTING employee   TYPE string
                leave_type TYPE string
                start_date TYPE d
                end_date   TYPE d
                reason     TYPE string
      RETURNING VALUE(result) TYPE ty_result.
    METHODS decide
      IMPORTING request_id TYPE i
                manager    TYPE string
                decision   TYPE string
                remarks    TYPE string OPTIONAL
      RETURNING VALUE(result) TYPE ty_result.
    METHODS get_requests
      IMPORTING employee TYPE string OPTIONAL
                status   TYPE string OPTIONAL
                manager  TYPE string OPTIONAL
                date_on  TYPE d OPTIONAL
      RETURNING VALUE(rows) TYPE ty_requests.
  PRIVATE SECTION.
    TYPES:
      BEGIN OF ty_employee,
        id         TYPE string,
        name       TYPE string,
        department TYPE string,
        manager    TYPE string,
        joined     TYPE d,
      END OF ty_employee,
      BEGIN OF ty_category,
        id       TYPE string,
        max_days TYPE i,
      END OF ty_category.
    DATA employees TYPE HASHED TABLE OF ty_employee WITH UNIQUE KEY id.
    DATA categories TYPE HASHED TABLE OF ty_category WITH UNIQUE KEY id.
    DATA requests TYPE ty_requests.
    CLASS-METHODS valid_date
      IMPORTING day_value TYPE d
      RETURNING VALUE(valid) TYPE abap_bool.
ENDCLASS.

CLASS zcl_leaveflow_ss26 IMPLEMENTATION.
  METHOD constructor.
    employees = VALUE #(
      ( id = 'E00101' name = 'Shivam Singh' department = 'IT'
        manager = 'M00001' joined = '20230101' )
      ( id = 'E00102' name = 'Ananya Sharma' department = 'Finance'
        manager = 'M00002' joined = '20230101' ) ).
    categories = VALUE #( ( id = 'CASL' max_days = 7 ) ( id = 'SICK' max_days = 10 )
                          ( id = 'EARN' max_days = 30 ) ( id = 'LWOP' max_days = 60 ) ).
  ENDMETHOD.

  METHOD valid_date.
    IF day_value IS INITIAL OR day_value CN '0123456789'.
      RETURN.
    ENDIF.
    DATA(year) = CONV i( day_value(4) ).
    DATA(month) = CONV i( day_value+4(2) ).
    DATA(day) = CONV i( day_value+6(2) ).
    IF year < 1 OR month < 1 OR month > 12 OR day < 1.
      RETURN.
    ENDIF.
    DATA(limit) = 31.
    CASE month.
      WHEN 4 OR 6 OR 9 OR 11.
        limit = 30.
      WHEN 2.
        limit = 28.
        IF year MOD 400 = 0 OR ( year MOD 4 = 0 AND year MOD 100 <> 0 ).
          limit = 29.
        ENDIF.
    ENDCASE.
    valid = xsdbool( day <= limit ).
  ENDMETHOD.

  METHOD apply_leave.
    READ TABLE employees WITH TABLE KEY id = employee INTO DATA(person).
    IF sy-subrc <> 0.
      result-code = 'UNKNOWN_EMPLOYEE'.
      RETURN.
    ENDIF.
    READ TABLE categories WITH TABLE KEY id = leave_type INTO DATA(category).
    IF sy-subrc <> 0.
      result-code = 'UNKNOWN_TYPE'.
      RETURN.
    ENDIF.
    DATA(clean_reason) = condense( val = reason ).
    IF clean_reason IS INITIAL OR strlen( reason ) > 255.
      result-code = 'INVALID_REASON'.
      RETURN.
    ENDIF.
    IF valid_date( start_date ) = abap_false OR valid_date( end_date ) = abap_false
       OR start_date > end_date OR start_date < person-joined.
      result-code = 'INVALID_DATES'.
      RETURN.
    ENDIF.
    DATA total TYPE i.
    total = end_date - start_date + 1.
    IF total > category-max_days.
      result-code = 'OVER_LIMIT'.
      RETURN.
    ENDIF.
    LOOP AT requests INTO DATA(other).
      IF other-employee = employee AND other-status <> 'R'
          AND other-start_date <= end_date AND other-end_date >= start_date.
        result-code = 'OVERLAP'.
        RETURN.
      ENDIF.
    ENDLOOP.
    " Records are append-only in this single-run exercise.
    result-request_id = lines( requests ) + 1.
    APPEND VALUE #( request_id = result-request_id employee = person-id
      name = person-name department = person-department manager = person-manager
      leave_type = category-id start_date = start_date end_date = end_date
      days = total reason = reason status = 'P' ) TO requests.
    result-code = 'PENDING'.
  ENDMETHOD.

  METHOD decide.
    " This checks the assigned manager. The demo has no authentication.
    READ TABLE requests WITH KEY request_id = request_id ASSIGNING FIELD-SYMBOL(<request>).
    IF sy-subrc <> 0.
      result-code = 'NOT_FOUND'.
      RETURN.
    ENDIF.
    IF <request>-manager <> manager.
      result-code = 'WRONG_MANAGER'.
      RETURN.
    ENDIF.
    IF <request>-status <> 'P'.
      result-code = 'ALREADY_DECIDED'.
      RETURN.
    ENDIF.
    IF ( decision <> 'A' AND decision <> 'R' ) OR strlen( remarks ) > 255.
      result-code = 'INVALID_DECISION'.
      RETURN.
    ENDIF.
    <request>-status = decision.
    <request>-remarks = remarks.
    result-request_id = request_id.
    result-code = COND #( WHEN decision = 'A' THEN 'APPROVED' ELSE 'REJECTED' ).
  ENDMETHOD.

  METHOD get_requests.
    LOOP AT requests INTO DATA(item).
      IF ( employee IS INITIAL OR item-employee = employee )
          AND ( status IS INITIAL OR item-status = status )
          AND ( manager IS INITIAL OR item-manager = manager )
          AND ( date_on IS INITIAL OR ( item-start_date <= date_on AND item-end_date >= date_on ) ).
        APPEND item TO rows.
      ENDIF.
    ENDLOOP.
  ENDMETHOD.

  METHOD if_oo_adt_classrun~main.
    DATA(today) = cl_abap_context_info=>get_system_date( ).
    DATA(tomorrow) = CONV d( today + 1 ).
    DATA(later) = CONV d( today + 8 ).
    DATA(demo) = NEW zcl_leaveflow_ss26( ).
    out->write( |LeaveFlow / Employee Leave Management / { today DATE = ISO }| ).
    DATA(first) = demo->apply_leave( employee = 'E00101' leave_type = 'CASL'
      start_date = today end_date = tomorrow reason = 'Family commitment' ).
    out->write( |Request { first-request_id } for Shivam Singh: { first-code }| ).
    DATA(conflict) = demo->apply_leave( employee = 'E00101' leave_type = 'SICK'
      start_date = tomorrow end_date = tomorrow reason = 'Appointment' ).
    out->write( |Same employee, shared date: { conflict-code }| ).
    DATA(approval) = demo->decide( request_id = first-request_id manager = 'M00001'
      decision = 'A' remarks = 'Coverage confirmed' ).
    out->write( |Manager decision: { approval-code }| ).
    DATA(retry) = demo->decide( request_id = first-request_id manager = 'M00001' decision = 'R' ).
    out->write( |Attempted second decision: { retry-code }| ).
    DATA(second) = demo->apply_leave( employee = 'E00102' leave_type = 'EARN'
      start_date = later end_date = later reason = 'Travel' ).
    DATA(rejection) = demo->decide( request_id = second-request_id manager = 'M00002'
      decision = 'R' remarks = 'Please reschedule' ).
    out->write( |Request { second-request_id } for Ananya Sharma: { rejection-code }| ).
    DATA(third) = demo->apply_leave( employee = 'E00102' leave_type = 'EARN'
      start_date = later end_date = later reason = 'Revised coverage plan' ).
    out->write( |Reapplication { third-request_id }: { third-code }| ).
    DATA(active) = demo->get_requests( status = 'A' date_on = today ).
    DATA(pending) = demo->get_requests( status = 'P' ).
    out->write( |Approved today: { lines( active ) } / Pending review: { lines( pending ) }| ).
    DATA(report) = demo->get_requests( ).
    out->write( report ).
  ENDMETHOD.
ENDCLASS.
