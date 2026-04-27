# 875 Trade Partner Comparison

Compiled 4 mapping(s).

## Mapping Summary

- **Affiliated Foods - Daily's**: SBFDSi87551AFFILd_Spec_v3.0 (Grocery Products Purchase Order, 004010UCS, inbound, active) - Workbook metadata lists trading partner as 'Nash Finch Company'. Workbook creation date: 03/18/2021. Target interface: LoadSalesOrder.
- **Associated Food Stores**: SBFDSi87541uAFSd_Spec_v1.0 (Grocery Products Purchase Order, 004010UCS, inbound, active) - Workbook metadata lists trading partner as 'AFS'. Workbook creation date: 05/18/2021. Target interface: LoadSalesOrder.
- **C&S Wholesale**: SBFDSi87541uCSWHGd_Spec_v1.0 (Grocery Products Purchase Order, 004010UCS, inbound, active) - Workbook metadata lists trading partner as 'C&S Wholesale Grocers'. Workbook creation date: 10/27/2025. Target interface: LoadSalesOrder.
- **Example Grocery**: ExampleGrocery_875_Inbound (Grocery Products Purchase Order, 004010, inbound, active) - Replace sample values with the actual partner-specific rules from the correlation document.

## Side-by-Side Fields

| Field | Affiliated Foods - Daily's | Associated Food Stores | C&S Wholesale | Example Grocery |
| --- | --- | --- | --- | --- |
| @languageCode | Map "GB" | Map "GB" | Map "GB" |  |
| @releaseID | Map "9.2" | Map "9.2" | Map "9.2" |  |
| @systemEnvironmentCode | Map "Production" | Map "Production" | Map "Production" |  |
| @versionID | Map "2.10.0" | Map "2.10.0" | Map "2.10.0" |  |
| ApplicationArea/BODID | Use Lookup table SBFDS_APP_ID_LKUP (Use this Lookup first "TP ISA~Client ISA~N9_02>IA~DPM") and return SenderID value \| Same Mapping | Concat ("opentext:875:","Sender_ID:","MS_MsgCounterTable") Use Lookup table SBFDS_APP_ID_LKUP and return SenderID value \| SAME MAPPING | Concat ("opentext:875:","Sender_ID:","MS_MsgCounterTable") Use Lookup table SBFDS_APP_ID_LKUP and return SenderID value \| Same Mapping |  |
| ApplicationArea/CreationDateTime | Map CurrentDateTime Concat (CurrentDate,"T",CurrentTime,"-05:00") \| Same Mapping | Map CurrentDateTime Concat (CurrentDate,"T",CurrentTime,"-05:00") \| SAME MAPPING | Map CurrentDateTime Concat (CurrentDate,"T",CurrentTime,"-05:00") \| Same Mapping |  |
| ApplicationArea/Sender/ComponentID | Map ST01 | Map ST01 | Map ST01 |  |
| ApplicationArea/Sender/ConfirmationCode | Map "OnError" | Map "OnError" | Map "OnError" |  |
| ApplicationArea/Sender/LogicalID | Use Lookup table SBFDS_LOGICAL_ID_LKUP and return LogicalID | Use Lookup table SBFDS_LOGICAL_ID_LKUP and return LogicalID | Use Lookup table SBFDS_LOGICAL_ID_LKUP and return LogicalID |  |
| ApplicationArea/Sender/ReferenceID | Use Lookup table SBFDS_APP_ID_LKUP (Use this Lookup first "TP ISA~Client ISA~N9_02>IA~DPM") and return SenderID value | Use Lookup table SBFDS_APP_ID_LKUP and return SenderID value | Use Lookup table SBFDS_APP_ID_LKUP and return SenderID value |  |
| BEG01 Purpose Code |  |  |  | 00 |
| BEG02 Order Type Code |  |  |  | SA |
| BEG03 Purchase Order Number |  |  |  | Required |
| DTM02 Requested Delivery Date |  |  |  | YYYYMMDD |
| DataArea/Load/AccountingEntityID | Map "100_800" | Map "100_800" | Map "100_800" |  |
| DataArea/Load/ActionCriteria/ActionExpression/@actionCode | IF G50_01_473 = ( "N" \| "SA \| "NE") then "Add" Else IF G50_01_473 = ( "CP" \| "R") then "Replace" | IF G50_01_473 = ( "N" \| "SA \| "NE") then "Add" Else IF G50_01_473 = ( "CP" \| "R") then "Replace" | IF G50_01_473 in ( "N","X") then "Add" Else "Replace" |  |
| DataArea/Load/TenantID | Map "infor" | Map "infor" | Map "infor" |  |
| DataArea/SalesOrder/SalesOrderHeader/AlternateDocumentID/ID | Map G50_03_324 | Map G50_03_324 | Map G50_03_324 |  |
| DataArea/SalesOrder/SalesOrderHeader/AlternateDocumentID/ID/@schemeName | Use Lookup table SBFDS_APP_ID_LKUP (Use this Lookup first "TP ISA~Client ISA~N9_02>IA~DPM") and return SenderID value | Use Lookup table SBFDS_APP_ID_LKUP and return SenderID value | Use Lookup table SBFDS_APP_ID_LKUP and return SenderID value |  |
| DataArea/SalesOrder/SalesOrderHeader/BillToParty | IF N1_01_98 = "BT" then | IF N1_01_98 = "BT" then | IF N1_01_98 = "BT" then |  |
| DataArea/SalesOrder/SalesOrderHeader/BillToParty/Location/Address/AddressLine | IF N1_01_98 = "BT" Map N3_01_166 \| See Note 3 | IF N1_01_98 = "BT" Map N3_01_166 \| See Note 3 | IF N1_01_98 = "BT" Map N3_01_166 \| Same Mapping |  |
| DataArea/SalesOrder/SalesOrderHeader/BillToParty/Location/Address/AttentionOfName | IF N1_01_98 = "BT" Map N2_01_93 | IF N1_01_98 = "BT" Map N2_01_93 | IF N1_01_98 = "BT" Map N2_01_93 |  |
| DataArea/SalesOrder/SalesOrderHeader/BillToParty/Location/Address/CityName | IF N1_01_98 = "BT" Map N4_01_19 | IF N1_01_98 = "BT" Map N4_01_19 | IF N1_01_98 = "BT" Map N4_01_19 |  |
| DataArea/SalesOrder/SalesOrderHeader/BillToParty/Location/Address/CountrySubDivisionCode | IF N1_01_98 = "BT" Map N4_02_156 | IF N1_01_98 = "BT" Map N4_02_156 | IF N1_01_98 = "BT" Map N4_02_156 |  |
| DataArea/SalesOrder/SalesOrderHeader/BillToParty/Location/Address/PostalCode | IF N1_01_98 = "BT" Map N4_03_116 | IF N1_01_98 = "BT" Map N4_03_116 | IF N1_01_98 = "BT" Map N4_03_116 |  |
| DataArea/SalesOrder/SalesOrderHeader/BillToParty/Name | IF N1_01_98 = "BT" Map N1_02_93 | IF N1_01_98 = "BT" Map N1_02_93 | IF N1_01_98 = "BT" Map N1_02_93 |  |
| DataArea/SalesOrder/SalesOrderHeader/BillToParty/PartyIDs/ID | IF N1_01_98 = "BT" Map N1_04_67 | IF N1_01_98 = "BT" Map N1_04_67 | IF N1_01_98 = "BT" Map N1_04_67 |  |
| DataArea/SalesOrder/SalesOrderHeader/CarrierParty/Name | Map G66_05_387 | Map G66_05_387 | Remove Mapping |  |
| DataArea/SalesOrder/SalesOrderHeader/Description | Map G61_02_93 if exists | Map G61_02_93 if exists | Map G61_02_93 if exists |  |
| DataArea/SalesOrder/SalesOrderHeader/Description/@type | "ContactName" | "ContactName" | "ContactName" |  |
| DataArea/SalesOrder/SalesOrderHeader/DistributedCharge/Amount | G72_08_360 | Map G72_08_360 | G72_08_360 |  |
| DataArea/SalesOrder/SalesOrderHeader/DistributedCharge/Calculation/Formula |  | Map G72_09_332 | Remove Mapping |  |
| DataArea/SalesOrder/SalesOrderHeader/DistributedCharge/ID | Map G72_01_340 | Map G72_01_340 | Map G72_01_340 |  |
| DataArea/SalesOrder/SalesOrderHeader/DistributedCharge/ReasonCode | Map G72_02_331 | Map G72_02_331 | Map G72_02_331 |  |
| DataArea/SalesOrder/SalesOrderHeader/DocumentDateTime | Map G50_02_373 Concat ("G50_02_373","T","00:00:00","-05:00") | Map G50_02_373 Concat ("G50_02_373","T","00:00:00","-05:00") | Map G50_02_373 Concat ("G50_02_373","T","00:00:00","-05:00") |  |
| DataArea/SalesOrder/SalesOrderHeader/DocumentID/ID | Map G50_03_324 | Map G50_03_324 | Map G50_03_324 |  |
| DataArea/SalesOrder/SalesOrderHeader/DocumentID/ID/@accountingEntity | Map "100_800" | Map "100_800" | Map "100_800" |  |
| DataArea/SalesOrder/SalesOrderHeader/Note | Map NTE_02_352 | Map NTE_02_352 | Map NTE_02_352 |  |
| DataArea/SalesOrder/SalesOrderHeader/Note/@type | "Header" | "Header" | "Header" |  |
| DataArea/SalesOrder/SalesOrderHeader/RequiredDeliveryDateTime | IF G62_01_432 != NULL && G62_02_373 >0 then Concat (G62_02_373,"T","00:00:00") \| Map first true occurrence | IF G62_01_432 != "" && G62_02_373 >0 then Concat (G62_02_373,"T","00:00:00") \| Get First True Occ | IF G62_01_432 = "02" && G62_02_373 >0 then Concat (G62_02_373,"T","00:00:00") |  |
| DataArea/SalesOrder/SalesOrderHeader/ShipToParty/Location/Address/AddressLine | IF N1_01_98 = "ST" Map N3_01_166 \| See Note 4 | IF N1_01_98 = "ST" Map N3_01_166 \| See Note 4 | IF N1_01_98 = "ST" Map N3_01_166 \| Same Mapping |  |
| DataArea/SalesOrder/SalesOrderHeader/ShipToParty/Location/Address/AttentionOfName | IF N1_01_98 = "ST" Map N2_01_93 | IF N1_01_98 = "ST" Map N2_01_93 | IF N1_01_98 = "ST" Map N2_01_93 |  |
| DataArea/SalesOrder/SalesOrderHeader/ShipToParty/Location/Address/CityName | IF N1_01_98 = "ST" Map N4_01_19 | IF N1_01_98 = "ST" Map N4_01_19 | IF N1_01_98 = "ST" Map N4_01_19 |  |
| DataArea/SalesOrder/SalesOrderHeader/ShipToParty/Location/Address/CountrySubDivisionCode | IF N1_01_98 = "ST" Map N4_02_156 | IF N1_01_98 = "ST" Map N4_02_156 | IF N1_01_98 = "ST" Map N4_02_156 |  |
| DataArea/SalesOrder/SalesOrderHeader/ShipToParty/Location/Address/PostalCode | IF N1_01_98 = "ST" Map N4_03_116 | IF N1_01_98 = "ST" Map N4_03_116 | IF N1_01_98 = "ST" Map N4_03_116 |  |
| DataArea/SalesOrder/SalesOrderHeader/ShipToParty/Name | IF N1_01_98 = "ST" Map N1_02_93 | IF N1_01_98 = "ST" Map N1_02_93 | IF N1_01_98 = "ST" Map N1_02_93 |  |
| DataArea/SalesOrder/SalesOrderHeader/ShipToParty/PartyIDs/ID | IF N1_01_98 = "ST" Map N1_04_67 | IF N1_01_98 = "ST" Map N1_04_67 | IF N1_01_98 = "ST" Map N1_04_67 |  |
| DataArea/SalesOrder/SalesOrderHeader/SupplierParty | IF N1_01_98 = "VN" | IF N1_01_98 = "VN" | IF N1_01_98 = "VN" |  |
| DataArea/SalesOrder/SalesOrderHeader/SupplierParty/Location/Address/AddressLine | IF N1_01_98 = "VN" Map N3_01_166 \| See Note 5 | IF N1_01_98 = "VN" Map N3_01_166 \| See Note 5 | IF N1_01_98 = "VN" Map N3_01_166 \| Same Mapping |  |
| DataArea/SalesOrder/SalesOrderHeader/SupplierParty/Location/Address/AttentionOfName | IF N1_01_98 = "VN" Map N2_01_93 | IF N1_01_98 = "VN" Map N2_01_93 | IF N1_01_98 = "VN" Map N2_01_93 |  |
| DataArea/SalesOrder/SalesOrderHeader/SupplierParty/Location/Address/CityName | IF N1_01_98 = "VN" Map N4_01_19 | IF N1_01_98 = "VN" Map N4_01_19 | IF N1_01_98 = "VN" Map N4_01_19 |  |
| DataArea/SalesOrder/SalesOrderHeader/SupplierParty/Location/Address/CountrySubDivisionCode | IF N1_01_98 = "VN" Map N4_02_156 | IF N1_01_98 = "VN" Map N4_02_156 | IF N1_01_98 = "VN" Map N4_02_156 |  |
| DataArea/SalesOrder/SalesOrderHeader/SupplierParty/Location/Address/PostalCode | IF N1_01_98 = "VN" Map N4_03_116 | IF N1_01_98 = "VN" Map N4_03_116 | IF N1_01_98 = "VN" Map N4_03_116 |  |
| DataArea/SalesOrder/SalesOrderHeader/SupplierParty/Name | IF N1_01_98 = "VN" Map N1_02_93 | IF N1_01_98 = "VN" Map N1_02_93 | IF N1_01_98 = "VN" Map N1_02_93 |  |
| DataArea/SalesOrder/SalesOrderHeader/SupplierParty/PartyIDs/ID | IF N1_01_98 = "VN" Map N1_04_67 | IF N1_01_98 = "VN" Map N1_04_67 | IF N1_01_98 = "VN" Map N1_04_67 |  |
| DataArea/SalesOrder/SalesOrderHeader/TransportationTerm/IncotermsCode | Map G66_06_433 | Map G66_06_433 | Remove Mapping |  |
| DataArea/SalesOrder/SalesOrderLine | Detail Loop | Detail Loop | Detail Loop |  |
| DataArea/SalesOrder/SalesOrderLine/Description | Map G69_01_369 | Map G69_01_369 | Map G69_01_369 |  |
| DataArea/SalesOrder/SalesOrderLine/Description/@languageID | Map "ENG" | Map "ENG" | Map "ENG" |  |
| DataArea/SalesOrder/SalesOrderLine/Item/CustomerItemID/@agencyRole | IF G68_XX_235 = ("SK" \|"PI" \|"IT"\|"IN") then Map G68_XX_235 | IF G68_XX_235 = ("SK" \|"PI" \|"IT"\|"IN") then Map G68_XX_235 | IF G68_XX_235 = ("SK" \|"PI" \|"IT"\|"IN") then Map G68_XX_235 |  |
| DataArea/SalesOrder/SalesOrderLine/Item/CustomerItemID/ID | IF G68_XX_235 = ("SK" \|"PI" \|"IT"\|"IN") && G68_XX_234 != Null then Map G68_XX_234 | IF G68_XX_235 = ("SK" \|"PI" \|"IT"\|"IN") && G68_XX_234 != Null then Map G68_XX_234 | IF G68_XX_235 = ("SK" \|"PI" \|"IT"\|"IN") && G68_XX_234 != Null then Map G68_XX_234 |  |
| DataArea/SalesOrder/SalesOrderLine/Item/GTIN |  | IF G68_XX_235 = "UK" && G68_XX_234 != Null then Map G68_XX_234 |  |  |
| DataArea/SalesOrder/SalesOrderLine/Item/ItemID/@agencyRole | IF G68_XX_235 = "VN" then Map G68_XX_235 |  |  |  |
| DataArea/SalesOrder/SalesOrderLine/Item/ItemID/ID | IF G68_XX_235 = "VN" && G68_XX_234 != Null then Map G68_XX_234 |  |  |  |
| DataArea/SalesOrder/SalesOrderLine/Item/UPCID | Remove Mapping | Remove Mapping | Map G68_04_438 |  |
| DataArea/SalesOrder/SalesOrderLine/LineNumber | Counter Starts with 1 and Increment the SeqNo by "1" | Counter Starts with 1 and Increment the SeqNo by "1" | Counter Starts with 1 and Increment the SeqNo by "1" |  |
| DataArea/SalesOrder/SalesOrderLine/Quantity | Map G68_01_330 \| Map 4 decimal places | Map G68_01_330 \| Map 4 decimal places | Map G68_01_330 \| Same Mapping |  |
| DataArea/SalesOrder/SalesOrderLine/Quantity/@unitCode | Map G68_02_355 | Map G68_02_355 | Map G68_02_355 |  |
| DataArea/SalesOrder/SalesOrderLine/UnitPrice/Amount | Map G68_03_237 \| Map 4 decimal places | Map G68_03_237 \| Map 4 decimal places | Map G68_03_237 \| Same Mapping |  |
| N1 ST Ship To Name |  |  |  | Required |
| PID05 Description |  |  |  | Optional |
| PO101 Assigned Identification |  |  |  | Optional |
| PO102 Quantity Ordered |  |  |  | Required |
| PO103 Unit Of Measure |  |  |  | CA |
