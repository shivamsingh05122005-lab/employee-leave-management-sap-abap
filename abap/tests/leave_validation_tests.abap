" Insert in the Test Classes include of ZCL_LEAVE_MANAGER.
CLASS ltc_dates DEFINITION FINAL FOR TESTING DURATION SHORT RISK LEVEL HARMLESS.
  PRIVATE SECTION.
    METHODS same_day FOR TESTING RAISING zcx_leave.
    METHODS leap_year FOR TESTING RAISING zcx_leave.
    METHODS cross_year FOR TESTING RAISING zcx_leave.
    METHODS reversed FOR TESTING.
    METHODS impossible FOR TESTING.
    METHODS initial_date FOR TESTING.
    METHODS expect_invalid IMPORTING iv_start TYPE d iv_end TYPE d.
ENDCLASS.

CLASS ltc_dates IMPLEMENTATION.
  METHOD same_day.
    cl_abap_unit_assert=>assert_equals(
      act = zcl_leave_manager=>calculate_days( iv_start = '20260417' iv_end = '20260417' )
      exp = 1 ).
  ENDMETHOD.

  METHOD leap_year.
    cl_abap_unit_assert=>assert_equals(
      act = zcl_leave_manager=>calculate_days( iv_start = '20240228' iv_end = '20240301' )
      exp = 3 ).
  ENDMETHOD.

  METHOD cross_year.
    cl_abap_unit_assert=>assert_equals(
      act = zcl_leave_manager=>calculate_days( iv_start = '20261231' iv_end = '20270101' )
      exp = 2 ).
  ENDMETHOD.

  METHOD expect_invalid.
    TRY.
        zcl_leave_manager=>validate_dates( iv_start = iv_start iv_end = iv_end ).
        cl_abap_unit_assert=>fail( msg = 'Expected a checked date exception' ).
      CATCH zcx_leave.
        RETURN.
    ENDTRY.
  ENDMETHOD.

  METHOD reversed.
    expect_invalid( iv_start = '20260417' iv_end = '20260416' ).
  ENDMETHOD.

  METHOD impossible.
    expect_invalid( iv_start = '20250229' iv_end = '20250301' ).
  ENDMETHOD.

  METHOD initial_date.
    expect_invalid( iv_start = '00000000' iv_end = '20260301' ).
  ENDMETHOD.
ENDCLASS.
