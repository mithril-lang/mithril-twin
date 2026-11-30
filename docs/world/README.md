# Twin World source registry maintenance

`docs/world-source-registry.json` is an evidence catalog, not the World LICENCE gate. Its source ids, `licence_gate_decision`, `registration_ready`, and `person_scope` values follow the authoritative `world` catalog in `mithril-lang/mithril-fund/config/data-source-terms.json`.

Before changing the registry, fetch the current `mithril-fund` `main` revision and review every `world` entry. Keep the registry's provenance fields pinned to the observed fund commit, even when a checked-in test fixture intentionally freezes only the task's source-coverage boundary. The fixture at `packages/mith/test/fixtures/world-licence-catalog-45f0a80.json` records that boundary: the 10 stage-A sources and `fr-sirene`, with all person scopes set fail-closed.

MITHRIL-2603 covers the registry sync. The UAE and China decisions merged later on fund `main` are future work for this change. Adding them requires a fresh evidence review, licence gate sync, and update to the fixture and this note. Any source whose authoritative decision is not `redistribution-allowed` must not be marked `registration_ready`.

Person data is gated independently from licensing. `public-role` is the only value that can admit a person entity in the fund World gate. The authoritative catalog sets every source shared with this registry to `none`, and Twin-only candidates use the same fail-closed value, so the registry admits legal-entity facts only. The owner's earlier public-role policy does not override the per-source gate decision.

Twin-only candidates absent from the authoritative `world` catalog use `licence_gate_decision: "not-in-world-catalog"`, `registration_ready: false`, and `person_scope: "none"`. The checked-in fixture names those rows separately so the test cannot mistake local evidence for gate approval.
