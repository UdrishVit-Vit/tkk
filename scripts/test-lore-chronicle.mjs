import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { HISTORY_THREAD } from '../app/data/loreHistory.js'
import { SHARD_ERAS } from '../app/data/loreShardEras.js'

const content = JSON.parse(readFileSync(new URL('../app/data/loreHistoryContent.generated.json', import.meta.url)))
const expected = [
  ['zhertva-purusha', 0],
  ['epoha-rassveta', 1],
  ['epoha-pererozhdeniya', 4],
  ['epoha-sveta', 0],
  ['epoha-lyudey', 9],
  ['epoha-vosstanovleniya', 13],
  ['vremya-vetrov', 10],
]

test('chronicle and atlas use the same seven stable epoch slugs', () => {
  assert.deepEqual(HISTORY_THREAD.sections.map(section => section.slug), expected.map(([slug]) => slug))
  assert.deepEqual(content.eras.map(era => [era.slug, era.chapters.length]), expected)
  assert.deepEqual(SHARD_ERAS.map(era => era.history), expected.map(([slug]) => slug))
})

test('witness routes are unique and original prose and verse remain typed', () => {
  const witnesses = content.eras.flatMap(era => era.chapters.map(chapter => ({
    ...chapter,
    route: `/lore/history/${era.slug}?chapter=${chapter.slug}`,
  })))
  assert.equal(witnesses.length, 37)
  assert.equal(new Set(witnesses.map(witness => witness.route)).size, witnesses.length)
  for (const era of content.eras) {
    const blocks = [...era.intro, ...era.chapters.flatMap(witness => witness.blocks)]
    for (const block of blocks) {
      assert.ok(['prose', 'verse'].includes(block.type))
      assert.ok(block.paragraphs.length && block.paragraphs.every(text => typeof text === 'string' && text.trim()))
    }
  }
})

test('all eight original knotwork files are present', () => {
  const assets = ['/assets/nodes/historia.webp', ...HISTORY_THREAD.sections.map(era => era.emblem)]
  assert.equal(new Set(assets).size, 8)
  for (const asset of assets) {
    const bytes = readFileSync(new URL(`../public${asset}`, import.meta.url))
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', asset)
  }
})
