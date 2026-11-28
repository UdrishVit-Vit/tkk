<script setup>
import { HISTORY_THREAD } from '~/data/loreHistory.js'
import historyContent from '~/data/loreHistoryContent.generated.json'
import { LORE_GLOSSARY_ARCHIVE } from '~/data/loreGlossary.js'
import { SHARD_ERAS } from '~/data/loreShardEras.js'

defineEmits(['up'])

const scroller = ref(null)
const activeEra = ref('')
const contentByEra = new Map(historyContent.eras.map(era => [era.slug, era]))
const eras = HISTORY_THREAD.sections.map(section => ({
  ...section,
  content: contentByEra.get(section.slug),
  terms: LORE_GLOSSARY_ARCHIVE.filter(term => term.history === section.slug),
  atlas: SHARD_ERAS.find(era => era.history === section.slug),
}))
const sectionElements = new Map()

function setSectionElement(slug, element) {
  if (element) sectionElements.set(slug, element)
  else sectionElements.delete(slug)
}

function trackEra() {
  const viewport = scroller.value
  if (!viewport) return
  const threshold = viewport.getBoundingClientRect().top + viewport.clientHeight * .3
  let visible = ''
  for (const era of eras) {
    const element = sectionElements.get(era.slug)
    if (element && element.getBoundingClientRect().top <= threshold) visible = era.slug
  }
  activeEra.value = visible
}

function restoreFragment() {
  const slug = window.location.hash.slice(1)
  const target = sectionElements.get(slug) || (slug === 'history-top' ? document.getElementById(slug) : null)
  target?.scrollIntoView({ block: 'start' })
  trackEra()
}

function jumpByKey(event) {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented) return
  if (!['PageUp', 'PageDown', 'Home'].includes(event.key)) return

  const index = eras.findIndex(era => era.slug === activeEra.value)
  const nextIndex = event.key === 'PageDown' ? Math.min(index + 1, eras.length - 1) : index - 1
  const destination = event.key === 'Home' ? 'history-top' : eras[nextIndex]?.slug || 'history-top'
  event.preventDefault()
  if (window.location.hash === `#${destination}`) restoreFragment()
  else window.location.hash = destination
}

onMounted(() => {
  restoreFragment()
  window.addEventListener('hashchange', restoreFragment)
  window.addEventListener('resize', trackEra)
})

onBeforeUnmount(() => {
  window.removeEventListener('hashchange', restoreFragment)
  window.removeEventListener('resize', trackEra)
})
</script>

<template>
  <main class="lore-history chronicle">
    <div ref="scroller" class="lore-viewport chronicle-viewport" role="region" aria-label="Летопись" tabindex="0" @scroll.passive="trackEra" @keydown="jumpByKey">
      <header id="history-top" class="chronicle-cover" tabindex="-1">
        <div class="lore-history__texture chronicle-imprint" aria-hidden="true" />
        <div class="chronicle-cover__interior">
          <div class="chronicle-cover__copy">
            <p class="chronicle-meta">{{ HISTORY_THREAD.eyebrow }}</p>
            <h1>{{ HISTORY_THREAD.title }}</h1>
            <p class="chronicle-prose chronicle-cover__lead">{{ HISTORY_THREAD.lead }}</p>
            <aside class="chronicle-archive" aria-labelledby="history-archive-label">
              <h2 id="history-archive-label" class="chronicle-meta">Архив Башни</h2>
              <p class="chronicle-prose">{{ HISTORY_THREAD.archiveNote }}</p>
            </aside>
          </div>
          <button type="button" class="chronicle-seal chronicle-seal--cover" aria-label="Вернуться к карте Lore" @click="$emit('up')">
            <img src="/assets/nodes/historia.webp" width="256" height="256" alt="" decoding="async">
          </button>
        </div>
      </header>

      <div class="chronicle-layout">
        <nav class="chronicle-toc" aria-label="Оглавление эпох">
          <h2 class="chronicle-meta">Нить времени</h2>
          <ol>
            <li v-for="era in eras" :key="era.slug">
              <a :href="`#${era.slug}`" :aria-current="activeEra === era.slug ? 'location' : undefined">{{ era.title }}</a>
            </li>
          </ol>
        </nav>

        <div class="chronicle-thread">
          <article
            v-for="(era, index) in eras"
            :id="era.slug"
            :key="era.slug"
            :ref="element => setSectionElement(era.slug, element)"
            class="chronicle-epoch"
            :class="{ 'chronicle-epoch--reverse': index % 2 }"
            :aria-labelledby="`history-heading-${era.slug}`"
            :data-current="activeEra === era.slug || undefined"
            tabindex="-1"
          >
            <header class="chronicle-epoch__heading">
              <div class="chronicle-epoch__copy">
                <p class="chronicle-meta">{{ era.label }}</p>
                <h2 :id="`history-heading-${era.slug}`">
                  <NuxtLink :to="`/lore/history/${era.slug}`">{{ era.title }}</NuxtLink>
                </h2>
                <p class="chronicle-prose">{{ era.summary }}</p>
              </div>
              <i class="chronicle-marker" aria-hidden="true" />
              <NuxtLink
                class="chronicle-seal chronicle-seal--epoch"
                :to="`/lore/history/${era.slug}`"
                :aria-label="`Открыть летопись: ${era.title}`"
              >
                <img :src="era.emblem" width="256" height="256" alt="" decoding="async">
              </NuxtLink>
            </header>

            <div class="chronicle-reading">
              <LoreHistoryBlocks
                v-if="era.content?.intro.length"
                class="chronicle-introduction"
                :blocks="era.content.intro"
              />

              <section v-if="era.content?.chapters.length" class="chronicle-witnesses" :aria-labelledby="`history-witnesses-${era.slug}`">
                <h3 :id="`history-witnesses-${era.slug}`">Свидетельства</h3>
                <ol>
                  <li v-for="(chapter, chapterIndex) in era.content.chapters" :key="chapter.slug" :data-chapter="chapter.slug">
                    <details>
                      <summary>
                        <span class="chronicle-witness-number">{{ index }}.{{ chapterIndex + 1 }}</span>
                        <span>{{ chapter.title }}</span>
                      </summary>
                      <LoreHistoryBlocks :blocks="chapter.blocks" class="chronicle-witness-text" />
                    </details>
                    <NuxtLink
                      class="chronicle-chapter-link"
                      :to="{ path: `/lore/history/${era.slug}`, query: { chapter: chapter.slug } }"
                      :aria-label="`Открыть отдельную страницу: ${chapter.title}`"
                    >↗</NuxtLink>
                  </li>
                </ol>
              </section>

              <details class="chronicle-related">
                <summary>Связанные материалы</summary>
                <ul>
                  <li v-if="era.atlas"><NuxtLink :to="{ path: '/lore/shards', query: { era: era.atlas.id } }">Осколки · {{ era.title }}</NuxtLink></li>
                  <li v-if="era.terms.some(term => term.id === 'sadhiyary')"><NuxtLink to="/lore/pantheon/sadhiyary">Пантеон · Садхияры</NuxtLink></li>
                  <li v-for="term in era.terms" :key="term.id">
                    <NuxtLink :to="`/lore/glossary/${term.id}`">{{ term.term }}</NuxtLink>
                  </li>
                </ul>
              </details>

              <nav class="chronicle-directions" :aria-label="`Переходы: ${era.title}`">
                <a v-if="index > 0" :href="`#${eras[index - 1].slug}`">← {{ eras[index - 1].title }}</a>
                <a v-else href="#history-top">↑ Начало летописи</a>
                <a v-if="index + 1 < eras.length" :href="`#${eras[index + 1].slug}`">{{ eras[index + 1].title }} →</a>
                <a v-else href="#history-top">↑ К началу</a>
              </nav>
            </div>
          </article>
          <footer class="chronicle-end"><i aria-hidden="true" />Нить продолжается</footer>
        </div>
      </div>
    </div>
  </main>
</template>

<style scoped src="../assets/css/living-chronicle.css"></style>
