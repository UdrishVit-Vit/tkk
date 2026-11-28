import assert from 'node:assert/strict'
import { test } from 'node:test'
import { HISTORY_THREAD } from '../app/data/loreHistory.js'
import { SHARD_ERAS, SHARD_CELESTIAL_BODIES } from '../app/data/loreShardEras.js'
import { SHARD_NODE_STORIES } from '../app/data/loreShardStories.js'
import { shardEraReading, shardNodeTimeline } from '../app/data/loreShardExperience.js'

test('the atlas eras follow the Chronicle and retain their existing identifiers', () => {
  assert.deepEqual(SHARD_ERAS.map(era => era.id), [
    'zhertva-purusha', 'epoha-rassveta', 'epoha-pererozhdeniya', 'epoha-sveta',
    'epoha-lyudey', 'epoha-vosstanovleniya', 'vremya-vetrov',
  ])
  for (const era of SHARD_ERAS) {
    assert.ok(JSON.stringify(HISTORY_THREAD).includes(era.history))
  }
})

test('every canonical celestial sign and listed central layer has a dossier', () => {
  const layerIds = SHARD_ERAS.flatMap(era => era.centerLayers.map(layer => layer.id))
  const ids = new Set([...Object.keys(SHARD_CELESTIAL_BODIES), ...layerIds])
  for (const id of ids) assert.ok(SHARD_NODE_STORIES[id]?.text, id)
  assert.equal(Object.keys(SHARD_NODE_STORIES).length, 19)
  for (const era of SHARD_ERAS) {
    for (const id of [...era.suns, ...era.moons, ...era.centerLayers.map(layer => layer.id)]) {
      assert.ok(shardEraReading(id, era).length > 0, era.id + ':' + id)
    }
  }
})

test('dossier timelines retain valid era references in chronological order', () => {
  const ids = SHARD_ERAS.map(era => era.id)
  for (const id of Object.keys(SHARD_NODE_STORIES)) {
    const timeline = shardNodeTimeline(id)
    const positions = timeline.map(entry => ids.indexOf(entry.id))
    assert.ok(positions.every((position, index) => position >= 0 && (index === 0 || position > positions[index - 1])))
    assert.ok(timeline.every(entry => entry.title && entry.text))
  }
})