CLASS ltc_leaveflow DEFINITION FINAL FOR TESTING DURATION SHORT RISK LEVEL HARMLESS.
  PRIVATE SECTION.
    DATA subject TYPE REF TO zcl_leaveflow_ss26.
    METHODS setup.
    METHODS apply
      IMPORTING first_day TYPE d DEFAULT '20240228'
                last_day  TYPE d DEFAULT '20240301'
                employee  TYPE string DEFAULT 'E00101'
                category  TYPE string DEFAULT 'CASL'
                reason    TYPE string DEFAULT 'Personal leave'
      RETURNING VALUE(result) TYPE zcl_leaveflow_ss26=>ty_result.
    METHODS leap_boundary FOR TESTING.
    METHODS same_day FOR TESTING.
    METHODS invalid_intervals FOR TESTING.
    METHODS master_and_reason FOR TESTING.
    METHODS limit_per_request FOR TESTING.
    METHODS pending_collision FOR TESTING.
    METHODS approved_collision FOR TESTING.
    METHODS independent_people FOR TESTING.
    METHODS manager_assignment FOR TESTING.
    METHODS final_decision FOR TESTING.
    METHODS reapply_after_rejection FOR TESTING.
    METHODS report_filters FOR TESTING.
ENDCLASS.

CLASS ltc_leaveflow IMPLEMENTATION.
  METHOD setup.
    subject = NEW #( ).
  ENDMETHOD.

  METHOD apply.
    result = subject->apply_leave( employee = employee leave_type = category
      start_date = first_day end_date = last_day reason = reason ).
  ENDMETHOD.

  METHOD leap_boundary.
    DATA(result) = apply( ).
    DATA(rows) = subject->get_requests( ).
    cl_abap_unit_assert=>assert_equals( exp = 'PENDING' act = result-code ).
    cl_abap_unit_assert=>assert_equals( exp = 3 act = rows[ 1 ]-days ).
  ENDMETHOD.

  METHOD same_day.
    DATA(result) = apply( last_day = '20240228' ).
    DATA(rows) = subject->get_requests( ).
    cl_abap_unit_assert=>assert_equals( exp = 1 act = result-request_id ).
    cl_abap_unit_assert=>assert_equals( exp = 1 act = rows[ 1 ]-days ).
  ENDMETHOD.

  METHOD invalid_intervals.
    DATA(result) = apply( first_day = '20230229' ).
    cl_abap_unit_assert=>assert_equals( exp = 'INVALID_DATES' act = result-code ).
    result = apply( first_day = '20240302' ).
    cl_abap_unit_assert=>assert_equals( exp = 'INVALID_DATES' act = result-code ).
    result = apply( first_day = '20220101' ).
    cl_abap_unit_assert=>assert_equals( exp = 'INVALID_DATES' act = result-code ).
    result = apply( first_day = '21000229' last_day = '21000301' ).
    cl_abap_unit_assert=>assert_equals( exp = 'INVALID_DATES' act = result-code ).
  ENDMETHOD.

  METHOD master_and_reason.
    DATA(result) = apply( employee = 'E99999' ).
    cl_abap_unit_assert=>assert_equals( exp = 'UNKNOWN_EMPLOYEE' act = result-code ).
    result = apply( category = 'NONE' ).
    cl_abap_unit_assert=>assert_equals( exp = 'UNKNOWN_TYPE' act = result-code ).
    result = apply( reason = `   ` ).
    cl_abap_unit_assert=>assert_equals( exp = 'INVALID_REASON' act = result-code ).
    cl_abap_unit_assert=>assert_initial( act = subject->get_requests( ) ).
  ENDMETHOD.

  METHOD limit_per_request.
    DATA(result) = apply( last_day = '20240306' ).
    cl_abap_unit_assert=>assert_equals( exp = 'OVER_LIMIT' act = result-code ).
    result = apply( last_day = '20240305' ).
    cl_abap_unit_assert=>assert_equals( exp = 'PENDING' act = result-code ).
  ENDMETHOD.

  METHOD pending_collision.
    DATA(result) = apply( ).
    result = apply( first_day = '20240301' last_day = '20240302' category = 'SICK' ).
    cl_abap_unit_assert=>assert_equals( exp = 'OVERLAP' act = result-code ).
    result = apply( first_day = '20240302' last_day = '20240302' ).
    cl_abap_unit_assert=>assert_equals( exp = 2 act = result-request_id ).
  ENDMETHOD.

  METHOD approved_collision.
    DATA(result) = apply( ).
    result = subject->decide( request_id = result-request_id manager = 'M00001' decision = 'A' ).
    cl_abap_unit_assert=>assert_equals( exp = 'APPROVED' act = result-code ).
    result = apply( ).
    cl_abap_unit_assert=>assert_equals( exp = 'OVERLAP' act = result-code ).
  ENDMETHOD.

  METHOD independent_people.
    DATA(first) = apply( ).
    DATA(second) = apply( employee = 'E00102' ).
    cl_abap_unit_assert=>assert_equals( exp = 1 act = first-request_id ).
    cl_abap_unit_assert=>assert_equals( exp = 2 act = second-request_id ).
  ENDMETHOD.

  METHOD manager_assignment.
    DATA(first) = apply( ).
    DATA(result) = subject->decide( request_id = first-request_id manager = 'M00002' decision = 'A' ).
    cl_abap_unit_assert=>assert_equals( exp = 'WRONG_MANAGER' act = result-code ).
    result = subject->decide( request_id = first-request_id manager = 'M00001' decision = 'X' ).
    cl_abap_unit_assert=>assert_equals( exp = 'INVALID_DECISION' act = result-code ).
    result = subject->decide( request_id = 99 manager = 'M00001' decision = 'R' ).
    cl_abap_unit_assert=>assert_equals( exp = 'NOT_FOUND' act = result-code ).
    DATA(pending) = subject->get_requests( status = 'P' ).
    cl_abap_unit_assert=>assert_equals( exp = 1 act = lines( pending ) ).
  ENDMETHOD.

  METHOD final_decision.
    DATA(first) = apply( ).
    DATA(result) = subject->decide( request_id = first-request_id manager = 'M00001'
                                    decision = 'A' remarks = 'Approved by team lead' ).
    result = subject->decide( request_id = first-request_id manager = 'M00001' decision = 'R' ).
    cl_abap_unit_assert=>assert_equals( exp = 'ALREADY_DECIDED' act = result-code ).
    DATA(rows) = subject->get_requests( ).
    cl_abap_unit_assert=>assert_equals( exp = 'A' act = rows[ 1 ]-status ).
    cl_abap_unit_assert=>assert_equals( exp = 'Approved by team lead' act = rows[ 1 ]-remarks ).
  ENDMETHOD.

  METHOD reapply_after_rejection.
    DATA(first) = apply( ).
    DATA(result) = subject->decide( request_id = first-request_id manager = 'M00001' decision = 'R' ).
    cl_abap_unit_assert=>assert_equals( exp = 'REJECTED' act = result-code ).
    result = apply( ).
    cl_abap_unit_assert=>assert_equals( exp = 'PENDING' act = result-code ).
    cl_abap_unit_assert=>assert_equals( exp = 2 act = result-request_id ).
  ENDMETHOD.

  METHOD report_filters.
    DATA(first) = apply( ).
    DATA(result) = subject->decide( request_id = first-request_id manager = 'M00001' decision = 'A' ).
    result = apply( employee = 'E00102' ).
    DATA(rows) = subject->get_requests( employee = 'E00101' status = 'A' date_on = '20240301' ).
    cl_abap_unit_assert=>assert_equals( exp = 1 act = lines( rows ) ).
    rows = subject->get_requests( manager = 'M00002' status = 'P' ).
    cl_abap_unit_assert=>assert_equals( exp = 'E00102' act = rows[ 1 ]-employee ).
    rows = subject->get_requests( date_on = '20240302' ).
    cl_abap_unit_assert=>assert_initial( act = rows ).
  ENDMETHOD.
ENDCLASS.
