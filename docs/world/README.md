# Twin World source registry maintenance

`docs/world-source-registry.json` is an evidence catalog, not the World LICENCE gate. Its source ids, `licence_gate_decision`, `registration_ready`, and `person_scope` values follow the authoritative `world` catalog in `mithril-lang/mithril-fund/config/data-source-terms.json`.

Before changing the registry, fetch the current `mithril-fund` `main` revision and review every `world` entry. Keep the registry's provenance fields pinned to the observed fund commit. The fixture at `packages/mith/test/fixtures/world-licence-catalog-f7d3c053.json` records the full 15-row current-main catalog and its person scopes from fund `f7d3c053`.

MITHRIL-2603 covers the registry sync. The dispatch's premise that `ae-ded-commerce-registry` and the `cn-*` sources were unmerged was stale: they are merged on current fund `main`. This registry therefore includes all 15 authoritative World rows. Open pull requests absent from `main` remain out of scope. Any source whose authoritative decision is not `redistribution-allowed` must not be marked `registration_ready`.

Person data is gated independently from licensing. `public-role` is the only value that can admit a person entity in the fund World gate. The authoritative catalog sets every source shared with this registry to `none`, and Twin-only candidates use the same fail-closed value, so the registry admits legal-entity facts only. The owner's earlier public-role policy does not override the per-source gate decision.

Twin-only candidates absent from the authoritative `world` catalog use `licence_gate_decision: "not-in-world-catalog"`, `registration_ready: false`, and `person_scope: "none"`. The checked-in fixture names those rows separately so the test cannot mistake local evidence for gate approval.
