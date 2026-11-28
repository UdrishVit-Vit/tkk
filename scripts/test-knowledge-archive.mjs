import { registerHooks } from 'node:module'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { buildArchiveSearchIndex, normalizeArchiveText, searchArchive } from '../app/data/loreGlossarySearch.js'

registerHooks({
  resolve(specifier, context, nextResolve) {
    const result = nextResolve(specifier, context)
    return specifier.endsWith('.generated.json') ? { ...result, importAttributes: { type: 'json' } } : result
  },
})

const { LORE_GLOSSARY, LORE_GLOSSARY_CATEGORIES, LORE_GLOSSARY_SOURCES, LORE_ENTITY_TYPES } = await import('../app/data/loreGlossary.js')
const reference = JSON.parse(readFileSync(new URL('../reports/foundation-07/07.6-knowledge-archive/CONTENT-INTEGRITY.json', import.meta.url)))
const createMap = rows => Object.fromEntries(rows.map(row => [row.id, row]))
const configuration = {
  categories: createMap(LORE_GLOSSARY_CATEGORIES),
  types: createMap(LORE_ENTITY_TYPES),
  sources: LORE_GLOSSARY_SOURCES,
}

test('normalization preserves the canonical data while folding case, ё, separators and apostrophes', () => {
  assert.equal(normalizeArchiveText('  МОР’ХОР — ЁЖ  '), 'морхор еж')
  assert.equal(normalizeArchiveText('Морʼхор‑ёж'), 'морхор еж')
})

test('archive relevance precedes alphabetical order within a rank', () => {
  const indexed = buildArchiveSearchIndex([
    { id: 'definition', term: 'Другое', definition: 'Встречается высь' },
    { id: 'partial', term: 'Белая высь' },
    { id: 'alias', term: 'Небо', aliases: ['Высь'] },
    { id: 'prefix', term: 'Высь камней' },
    { id: 'exact', term: 'Высь' },
  ], configuration)
  const ids = ['exact', 'prefix', 'alias', 'partial', 'definition']
  assert.deepEqual(searchArchive(indexed, '  ВЫСЬ ').map(term => term.id), ids)
  assert.deepEqual(searchArchive(indexed, 'высь', 'desc').map(term => term.id), ids)
  assert.deepEqual(searchArchive(indexed, 'белая-вЫсь').map(term => term.id), ['partial'])
  assert.deepEqual(searchArchive(indexed, 'zz-missing'), [])
})

test('existing aliases, descriptions, source and category labels remain searchable', () => {
  const index = buildArchiveSearchIndex(LORE_GLOSSARY, configuration)
  assert.equal(searchArchive(index, '  ШАМАС  ')[0].id, 'shamas')
  assert.ok(searchArchive(index, 'Первоосновы').some(term => term.id === 'sadhiyary'))
  assert.ok(searchArchive(index, 'золотой солнечный диск').some(term => term.id === 'shamas'))
  assert.ok(searchArchive(index, 'Башня Мафраш').length > 10)
  assert.equal(searchArchive(index, '').length, reference.inventory.entries)
})

test('all merged entries, IDs, specialized fields, sources and relationships match the recorded content', () => {
  const hash = createHash('sha256').update(JSON.stringify(LORE_GLOSSARY)).digest('hex')
  assert.equal(hash, reference.fullDatasetSha256)
  assert.equal(new Set(LORE_GLOSSARY.map(term => term.id)).size, reference.inventory.uniqueIds)
  assert.equal(LORE_GLOSSARY_CATEGORIES.length, Object.keys(reference.inventory.categories).length)
})
