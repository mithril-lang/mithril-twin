import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = join(import.meta.dirname, '..', '..', '..')
const registry = JSON.parse(readFileSync(join(root, 'docs/world-source-registry.json'), 'utf8')) as {
  counts: Record<string, number>
  notes: string[]
  sources: Array<{
    id: string
    registration_ready: boolean
    licence_gate_decision: string
    person_scope: string
    caveats: string
  }>
}
const catalog = JSON.parse(readFileSync(
  join(root, 'packages/mith/test/fixtures/world-licence-catalog-f7d3c053.json'),
  'utf8',
)) as {
  reviewedSources: Array<{
    id: string
    catalog: string
    decision: string
    personScope: string
  }>
  localOnlySources: Array<{ id: string; reason: string }>
}

const authoritative = new Map(
  catalog.reviewedSources
    .filter((source) => source.catalog === 'world')
    .map((source) => [source.id, source]),
)
const localOnly = new Set(catalog.localOnlySources.map((source) => source.id))
const expectedIds = [...authoritative.keys(), ...localOnly]
const crawlPlanIds = new Set([
  'gleif',
  'nta-houjin-bangou',
  'sec-edgar',
  'wikidata',
  'govuk',
  'eu-whoiswho',
  'us-federal-agencies',
  'uk-companies-house',
  'de-handelsregister',
  'kr-dart',
  'nl-kvk',
  'ch-zefix',
  'ca-federal-corporations',
])
const authoritativeRowsOutsideCrawlPlan = [...authoritative.keys()]
  .filter((id) => !crawlPlanIds.has(id))
  .sort()

const expectRegistrySynced = (registryRows: typeof registry.sources) => {
  expect(registryRows.map((source) => source.id).sort()).toEqual(expectedIds.sort())
  for (const source of registryRows) {
    const expected = authoritative.get(source.id)
    if (expected) {
      expect(source.licence_gate_decision, source.id).toBe(expected.decision)
      expect(source.registration_ready, source.id).toBe(expected.decision === 'redistribution-allowed')
      expect(source.person_scope, source.id).toBe(expected.personScope)
    } else {
      expect(localOnly.has(source.id), source.id).toBe(true)
      expect(source.licence_gate_decision, source.id).toBe('not-in-world-catalog')
      expect(source.registration_ready, source.id).toBe(false)
      expect(source.person_scope, source.id).toBe('none')
    }
  }
}

describe('World source evidence registry', () => {
  it('matches authoritative ids, licence decisions and person scope', () => {
    expect(authoritative.size).toBe(15)
    expectRegistrySynced(registry.sources)
  })

  it('counts rows from the registry itself', () => {
    const registrationReady = registry.sources.filter((source) => source.registration_ready).length
    expect(registry.counts.verified).toBe(registry.sources.length)
    expect(registry.counts.registration_ready).toBe(registrationReady)
    expect(registry.counts.candidate).toBe(registry.sources.length - registrationReady)
    expect(registry.counts.authoritative_world_catalog_rows).toBe(authoritative.size)
    expect(authoritativeRowsOutsideCrawlPlan).toEqual([
      'ae-ded-commerce-registry',
      'cn-npc',
      'cn-shanghai-public-security',
      'cn-supreme-people-court',
      'fr-sirene',
    ])
    expect(registry.counts.authoritative_rows_outside_crawl_plan).toBe(
      authoritativeRowsOutsideCrawlPlan.length,
    )
    expect(registry.counts.explanation).toContain(
      `${authoritativeRowsOutsideCrawlPlan.length} authoritative fund-catalog rows`,
    )
  })

  it('keeps the KR candidate note aligned with its local-only classification', () => {
    const kr = catalog.localOnlySources.find((source) => source.id === 'kr-dart')
    expect(kr?.reason).toContain('no authoritative World LICENCE row')
    const note = registry.notes.find((entry) => entry.includes('KR OPENDART'))
    expect(note).toContain('not in the authoritative World catalog')
    expect(note).not.toMatch(/authoritative World LICENCE decision is/i)
  })

  it('keeps the Canada caveat fail-closed for person data', () => {
    const canada = registry.sources.find((source) => source.id === 'ca-federal-corporations')
    expect(canada?.person_scope).toBe('none')
    expect(canada?.caveats).toContain('API exposes director names and addresses')
    expect(canada?.caveats).toContain('registry admits no person entities')
    expect(canada?.caveats).toContain('authoritative World catalog has no Canada row')
    expect(canada?.caveats).toContain('person data remains fail-closed')
    expect(canada?.caveats).not.toContain('admitted by owner decision')
  })

  it('rejects legacy id, overclaim, missing-source and person-scope drift', () => {
    const drift = structuredClone(registry.sources)
    const first = drift[0]
    if (!first) throw new Error('Registry fixture must contain sources')
    first.id = 'gleif-lei'
    expect(() => expectRegistrySynced(drift)).toThrow()

    const overclaim = structuredClone(registry.sources)
    overclaim.find((source) => source.id === 'sec-edgar')!.registration_ready = true
    expect(() => expectRegistrySynced(overclaim)).toThrow()

    const missing = structuredClone(registry.sources).filter((source) => source.id !== 'fr-sirene')
    expect(() => expectRegistrySynced(missing)).toThrow()

    const personDrift = structuredClone(registry.sources)
    personDrift.find((source) => source.id === 'eu-whoiswho')!.person_scope = 'public-role'
    expect(() => expectRegistrySynced(personDrift)).toThrow()
  })
})
