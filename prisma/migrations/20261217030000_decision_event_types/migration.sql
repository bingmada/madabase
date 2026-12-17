-- Backward-compatible event allowlist expansion. Existing rows and IDs are retained.
ALTER TABLE "CommerceEvent" ADD CONSTRAINT "CommerceEvent_type_check_v3" CHECK ("eventType" IN ('content_view','cta_view','affiliate_click','shopping_view','shopping_filter','shopping_compare_add','shopping_compare_remove','shopping_compare_clear','shopping_model_open','shopping_more','decision_complete','decision_save','decision_view')) NOT VALID;
ALTER TABLE "CommerceEvent" VALIDATE CONSTRAINT "CommerceEvent_type_check_v3";
ALTER TABLE "CommerceEvent" DROP CONSTRAINT "CommerceEvent_type_check";
ALTER TABLE "CommerceEvent" RENAME CONSTRAINT "CommerceEvent_type_check_v3" TO "CommerceEvent_type_check";
