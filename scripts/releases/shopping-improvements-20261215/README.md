December 15 shopping improvements

Authorized by the owner: implement the assessment recommendations, appropriate additions, validate and publish directly. Operator skill is advisory.

Scope: saved comparison URLs, exact mesh port/pack filters, compact server-search library, FP300 and Papablic reference cleanup, two eero hardware references and one comparison, read-only aggregate report. New eero retail offers are unverified and have no purchase CTA.

Production diagnosis: December 5–14 UTC aggregate shows one affiliate-click session and no stored shopping events. The existing validated CommerceEvent_type_check permits only content_view, cta_view and affiliate_click. Journal contains 81 shopping_event_not_persisted entries since December 5, including current-day checks; this is an error count, not lost unique visitors.

The new shopping-schema.mjs checks this exact allowlist and expands it transactionally with a 2 s lock timeout and 15 s statement timeout. --verify-rollback inserts all ten allowed event types and rolls back; no application event is committed. Expansion is backward compatible with the old application. No historical events are backfilled.

Build off-server with Node 20. Controller preserves memory gates, immutable runtimes, retained assets, bounded activation and independent recovery. Pin HEAD, verify archive hashes and apply/verify the schema before prepare. Do not run source runtime.env as a shell script; node --env-file parses its values. Retired services remain stopped.

Validation: check-shopping-improvements, check-shopping-journey, check-guide-setup, check-click-reconciliation, type/lint checks, release builds and 40 mocked controller failure tests. Final rendered acceptance and publication receipts live alongside this document.
