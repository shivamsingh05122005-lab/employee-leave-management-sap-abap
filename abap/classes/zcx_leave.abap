CLASS zcx_leave DEFINITION PUBLIC INHERITING FROM cx_static_check
  FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    DATA detail TYPE string READ-ONLY.
    METHODS constructor IMPORTING iv_detail TYPE string.
ENDCLASS.

CLASS zcx_leave IMPLEMENTATION.
  METHOD constructor.
    super->constructor( ).
    detail = iv_detail.
  ENDMETHOD.
ENDCLASS.
