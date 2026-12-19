REPORT zleave_seed_data.

" Dedicated empty sandbox client only. One transaction and no UPDATE or MODIFY.
PARAMETERS p_dev AS CHECKBOX DEFAULT space.
PARAMETERS p_client TYPE mandt OBLIGATORY.

CLASS lcl_seed DEFINITION FINAL.
  PUBLIC SECTION.
    CLASS-METHODS insert_sample RAISING zcx_leave.
ENDCLASS.

CLASS lcl_seed IMPLEMENTATION.
  METHOD insert_sample.
    DATA lt_names TYPE STANDARD TABLE OF string WITH EMPTY KEY.
    DATA lt_jobs TYPE STANDARD TABLE OF string WITH EMPTY KEY.
    DATA lt_managers TYPE STANDARD TABLE OF zapprover WITH EMPTY KEY.
    DATA lt_employees TYPE STANDARD TABLE OF zemployee WITH EMPTY KEY.
    DATA lt_types TYPE STANDARD TABLE OF zleave_type WITH EMPTY KEY.
    DATA lt_requests TYPE STANDARD TABLE OF zleave_req WITH EMPTY KEY.
    DATA lv_key TYPE n LENGTH 5.
    DATA lv_serial TYPE n LENGTH 9.

    " Refuse mixed datasets, including partial master imports.
    SELECT SINGLE emp_id FROM zemployee INTO @DATA(lv_emp).
    IF sy-subrc = 0.
      RAISE EXCEPTION TYPE zcx_leave EXPORTING iv_detail = `Employee data exists. No changes.`.
    ENDIF.
    SELECT SINGLE approver_id FROM zapprover INTO @DATA(lv_apr).
    IF sy-subrc = 0.
      RAISE EXCEPTION TYPE zcx_leave EXPORTING iv_detail = `Manager data exists. No changes.`.
    ENDIF.
    SELECT SINGLE type_id FROM zleave_type INTO @DATA(lv_type).
    IF sy-subrc = 0.
      RAISE EXCEPTION TYPE zcx_leave EXPORTING iv_detail = `Leave types exist. No changes.`.
    ENDIF.
    SELECT SINGLE request_id FROM zleave_req INTO @DATA(lv_req).
    IF sy-subrc = 0.
      RAISE EXCEPTION TYPE zcx_leave EXPORTING iv_detail = `Leave data exists. No changes.`.
    ENDIF.

    lt_managers = VALUE #( mandt = sy-mandt
      ( approver_id = 'M00001' approver_name = 'Kavita Rao'
        department = 'IT' email = 'manager1@example.com' )
      ( approver_id = 'M00002' approver_name = 'Anil Verma'
        department = 'Finance' email = 'manager2@example.com' )
      ( approver_id = 'M00003' approver_name = 'Leena Roy'
        department = 'Human Resources' email = 'manager3@example.com' )
      ( approver_id = 'M00004' approver_name = 'Arjun Das'
        department = 'Marketing' email = 'manager4@example.com' )
      ( approver_id = 'M00005' approver_name = 'Naina Batra'
        department = 'Operations' email = 'manager5@example.com' ) ).
    lt_types = VALUE #( mandt = sy-mandt
      ( type_id = 'CASL' type_name = 'Casual Leave' max_days = 7 description = 'Personal commitments' )
      ( type_id = 'SICK' type_name = 'Sick Leave' max_days = 10 description = 'Health and recovery' )
      ( type_id = 'EARN' type_name = 'Earned Leave' max_days = 30 description = 'Planned holiday' )
      ( type_id = 'LWOP' type_name = 'Leave Without Pay' max_days = 60 description = 'Unpaid time off' ) ).
    lt_jobs = VALUE #( ( `Software Developer` ) ( `Financial Analyst` ) ( `HR Specialist` )
                       ( `Brand Associate` ) ( `Operations Analyst` ) ).
    lt_names = VALUE #(
      ( `Shivam Singh` ) ( `Ananya Sharma` ) ( `Rohan Mehta` ) ( `Priya Nair` ) ( `Aarav Patel` )
      ( `Isha Gupta` ) ( `Vikram Joshi` ) ( `Sneha Reddy` ) ( `Kabir Malhotra` ) ( `Diya Shah` )
      ( `Rahul Kapoor` ) ( `Meera Iyer` ) ( `Aditya Kumar` ) ( `Neha Mishra` ) ( `Varun Bose` )
      ( `Maya Sinha` ) ( `Kunal Saxena` ) ( `Aisha Khan` ) ( `Arnav Jain` ) ( `Tara Menon` )
      ( `Riya Desai` ) ( `Aman Yadav` ) ( `Pooja Sen` ) ( `Dev Khanna` ) ( `Sara Thomas` ) ).

    LOOP AT lt_names INTO DATA(lv_name).
      DATA(lv_index) = sy-tabix.
      DATA(lv_team) = ( lv_index - 1 ) MOD 5 + 1.
      DATA(ls_manager) = lt_managers[ lv_team ].
      lv_key = 100 + lv_index.
      DATA(ls_emp) = VALUE zemployee(
        mandt = sy-mandt emp_id = |E{ lv_key }| emp_name = lv_name
        designation = lt_jobs[ lv_team ] department = ls_manager-department
        email = |employee{ lv_key }@example.com| join_date = sy-datum - 540 - lv_index
        approver_id = ls_manager-approver_id ).
      APPEND ls_emp TO lt_employees.

      DO 3 TIMES.
        DATA(lv_round) = sy-index.
        lv_serial = lv_serial + 1.
        DATA(lv_kind) = ( lv_index + lv_round ) MOD 4 + 1.
        DATA(lv_days) = ( lv_index + lv_round ) MOD 3 + 1.
        DATA(lv_start) = CONV d( sy-datum - 130 + lv_round * 40 + lv_index ).
        IF lv_round = 3.
          lv_start = sy-datum + lv_index.
          IF lv_index <= 3.
            lv_start = sy-datum.
          ENDIF.
        ENDIF.
        DATA(lv_status) = COND zleave_req-status(
          WHEN lv_round = 3 AND lv_index > 3 THEN 'P'
          WHEN lv_index MOD 6 = 0 THEN 'R' ELSE 'A' ).
        DATA(lv_created) = COND d( WHEN lv_round = 3 THEN sy-datum - 2
                                    ELSE lv_start - 5 ).
        APPEND VALUE #( mandt = sy-mandt request_id = |S{ lv_serial }|
          emp_id = ls_emp-emp_id type_id = lt_types[ lv_kind ]-type_id
          start_date = lv_start end_date = lv_start + lv_days - 1
          total_days = lv_days reason = lt_types[ lv_kind ]-description
          approver_id = ls_emp-approver_id status = lv_status
          created_on = lv_created updated_on = lv_created
          remarks = COND #( WHEN lv_status = 'A' THEN 'Coverage confirmed'
                            WHEN lv_status = 'R' THEN 'Please reschedule' ) ) TO lt_requests.
      ENDDO.
    ENDLOOP.
    " A concurrent duplicate raises CX_SY_OPEN_SQL_DB. Roll back the entire set.
    INSERT zapprover FROM TABLE @lt_managers.
    INSERT zleave_type FROM TABLE @lt_types.
    INSERT zemployee FROM TABLE @lt_employees.
    INSERT zleave_req FROM TABLE @lt_requests.
  ENDMETHOD.
ENDCLASS.

START-OF-SELECTION.
  AUTHORITY-CHECK OBJECT 'ZLV_SEED' ID 'ACTVT' FIELD '01'.
  IF sy-subrc <> 0 OR p_dev <> abap_true OR p_client <> sy-mandt OR sy-mandt = '000'.
    MESSAGE 'Requires sandbox authorization, confirmation and current client.' TYPE 'E'.
  ENDIF.
  TRY.
      SELECT SINGLE cccategory FROM t000 WHERE mandt = @sy-mandt INTO @DATA(lv_role).
      IF sy-subrc <> 0 OR ( lv_role <> 'C' AND lv_role <> 'T' ).
        MESSAGE 'Seed restricted to a designated development or test client.' TYPE 'E'.
      ENDIF.
      lcl_seed=>insert_sample( ).
      COMMIT WORK AND WAIT.
      WRITE / 'Inserted 5 managers, 4 types, 25 employees and 75 requests.'.
    CATCH zcx_leave INTO DATA(lx_seed).
      ROLLBACK WORK.
      MESSAGE lx_seed->detail TYPE 'S' DISPLAY LIKE 'E'.
    CATCH cx_root INTO DATA(lx_error).
      ROLLBACK WORK.
      MESSAGE lx_error->get_text( ) TYPE 'S' DISPLAY LIKE 'E'.
  ENDTRY.
