<script setup>
definePageMeta({
  middleware: () => {
    const hostname = useRequestURL().hostname
    if (!['dev.enoa.club', 'localhost', '127.0.0.1', '[::1]'].includes(hostname)) {
      throw createError({ statusCode: 404, statusMessage: 'Page not found' })
    }
  },
})
useHead({ title: 'Мир Эноа — атлас и игровые системы', meta: [{ name: 'robots', content: 'noindex, nofollow' }] })

const sections = [
  { title: 'LORE', path: '/lore', emblem: 'lore', detail: 'Народы, осколки и предания Эноа' },
  { title: 'D&D 2014', path: '/dnd5e', emblem: '5e', detail: 'Классы, расы и правила пятой редакции' },
  { title: 'D&D 2024', path: '/dnd55e', emblem: '2024', detail: 'Виды, классы и обновлённые правила' },
  { title: 'Pathfinder', path: '/pf2e', emblem: 'pf', detail: 'Наследия и игровые механики второй редакции' },
]
</script>

<template>
  <div class="atlas-home" lang="ru">
    <div class="sheet">
      <header class="masthead">
        <a href="#start" class="wordmark" aria-label="Эноа — к началу"><img src="/assets/knot-main.png" alt="">ĒNOA</a>
        <nav class="utility" aria-label="Инструменты">
          <a href="/?panel=bookmarks">Закладки</a>
          <a class="search" href="/?panel=search"><span class="lens" aria-hidden="true"></span>Поиск</a>
        </nav>
      </header>
      <main id="start">
        <div class="opening">
          <div class="lead">
            <p class="salute">Солнце хранит, Искатель!</p>
            <h1>Мир Эноа</h1>
            <p class="intro">На дорогах Даскара сходятся истории народов расколотого мира. Здесь собраны их предания и правила для игры за вашим столом.</p>
            <a class="jump" href="#sections">Выбрать раздел <span aria-hidden="true">↓</span></a>
          </div>
          <figure class="map">
            <a href="/lore/geography">
              <img class="map-image" src="/assets/lore/geography/hanid-lands.webp" width="1800" height="1127" alt="Карта земель Ханидов с озером Млах и дорогами вокруг Тик-Чика" fetchpriority="high">
              <span class="map-caption"><span>Земли Ханидов</span><span>Открыть атлас <b aria-hidden="true">↗</b></span></span>
            </a>
          </figure>
        </div>
        <nav id="sections" class="directory" aria-labelledby="directory-title" tabindex="-1">
          <h2 id="directory-title">Разделы</h2>
          <div class="entries">
            <a v-for="section in sections" :key="section.path" :href="section.path" class="entry">
              <img :src="'/assets/knot-' + section.emblem + '.png'" alt="" width="46" height="46">
              <span class="entry-title">{{ section.title }}</span>
              <span class="entry-description">{{ section.detail }}</span>
              <span class="arrow" aria-hidden="true">↗</span>
            </a>
          </div>
        </nav>
      </main>
    </div>
  </div>
</template>

<style scoped>
.atlas-home {
  --paper: #f7f3e9;
  --ink: #25231f;
  --muted: #575349;
  --rule: #b0a99a;
  --seal: #853d2f;
  --display: 'FW Cormorant Garamond', Georgia, serif;
  --sans: 'FW Golos Text', Arial, sans-serif;
  background: var(--paper);
  color: var(--ink);
  color-scheme: light;
  font: 500 16px/1.45 var(--sans);
  min-height: 100svh;
}
.atlas-home *, .atlas-home *::before, .atlas-home *::after { box-sizing: border-box; }
.sheet { max-width: 1536px; margin: auto; padding: 0 clamp(20px, 5vw, 84px) clamp(32px, 6vw, 96px); }
.atlas-home a { color: inherit; text-decoration: none; }
.atlas-home a:focus-visible, .directory:focus-visible { outline: 3px solid var(--seal); outline-offset: 4px; }
.atlas-home h1, .atlas-home h2, .atlas-home p, .map { margin: 0; }
.masthead, .utility, .wordmark, .search, .map-caption, .jump { display: flex; align-items: center; }
.masthead { min-height: 76px; border-bottom: 1px solid var(--ink); justify-content: space-between; }
.wordmark { font: 600 36px/1 var(--display); gap: 12px; letter-spacing: .055em; }
.wordmark img, .entry img { object-fit: contain; filter: brightness(0) saturate(100%) invert(23%) sepia(38%) saturate(1182%) hue-rotate(326deg); }
.wordmark img { width: 34px; height: 34px; }
.utility { gap: 22px; font-size: 14px; }
.utility a { display: inline-flex; align-items: center; min-height: 44px; }
.utility a:hover, .jump:hover { color: var(--seal); text-decoration: underline; }
.search { gap: 9px; }
.lens { display: inline-block; width: 14px; height: 14px; border: 1.5px solid; border-radius: 50%; position: relative; }
.lens::after { content: ''; position: absolute; right: -4px; bottom: -2px; width: 6px; height: 1.5px; transform: rotate(45deg); background: currentColor; }
.opening { display: grid; grid-template-columns: minmax(0, .85fr) minmax(0, 1.15fr); gap: clamp(32px, 5.5vw, 90px); align-items: center; padding: clamp(40px, 4.5vw, 76px) 0; }
.salute { color: var(--seal); font-size: 12px; text-transform: uppercase; letter-spacing: .12em; }
.atlas-home h1 { margin: 9px 0 18px; font: 600 clamp(76px, 7.8vw, 120px)/.94 var(--display); letter-spacing: -.055em; }
.intro { max-width: 41ch; font: 400 clamp(17px, 1.45vw, 21px)/1.6 'FW Literata', Georgia, serif; }
.jump { width: fit-content; min-height: 44px; gap: 20px; margin-top: 22px; border-bottom: 1px solid var(--seal); font-size: 14px; }
.jump span, .arrow { color: var(--seal); }
.map a { display: block; }
.map-image { display: block; width: 100%; height: auto; }
.map-caption { justify-content: space-between; gap: 8px; padding-top: 8px; font-size: 13px; color: var(--muted); }
.map-caption span:first-child { font: 600 20px/1.1 var(--display); color: var(--ink); }
.map a:hover .map-caption span:last-child { text-decoration: underline; }
.directory { border-top: 1px solid var(--ink); scroll-margin-top: 16px; }
.atlas-home h2 { margin: 14px 0; font: 600 clamp(30px, 3vw, 44px)/1.1 var(--display); }
.entries { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); border-block: 1px solid var(--rule); }
.entry { display: grid; position: relative; align-content: start; gap: 5px; padding: 18px clamp(12px, 1.6vw, 26px) 23px; }
.entry + .entry { border-left: 1px solid var(--rule); }
.entry img { width: 46px; height: 46px; margin-bottom: 8px; }
.entry-title { font: 600 clamp(28px, 2.65vw, 43px)/1.1 var(--display); }
.entry-description { max-width: 25ch; color: var(--muted); font-size: 14px; line-height: 1.55; }
.arrow { position: absolute; right: 17px; top: 16px; font: 400 22px/1.2 Georgia, serif; }
.entry:hover, .entry:focus-visible { background: #ece6d8; }
.entry:hover .entry-title { color: var(--seal); }
@media (max-width: 820px) {
  .opening { gap: 24px; }
  .atlas-home h1 { font-size: clamp(58px, 9vw, 76px); }
  .entries { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .entry:nth-child(odd) { border-left: 0; }
  .entry:nth-child(n+3) { border-top: 1px solid var(--rule); }
}
@media (max-width: 620px) {
  .masthead { min-height: 62px; }
  .wordmark { font-size: 29px; gap: 7px; }
  .wordmark img { width: 27px; height: 27px; }
  .utility { font-size: 13px; gap: 15px; }
  .opening { grid-template-columns: 1fr; gap: 20px; padding: 28px 0 23px; }
  .atlas-home h1 { margin: 6px 0 10px; font-size: clamp(64px, 16vw, 88px); }
  .intro { font-size: 16px; line-height: 1.5; }
  .jump { margin-top: 8px; }
  .map-image { aspect-ratio: 2.5; object-fit: cover; object-position: 50% 51%; }
  .map-caption { font-size: 12px; }
  .map-caption span:first-child { font-size: 18px; }
  .entry { padding: 14px 9px 16px; }
  .entry img { width: 34px; height: 34px; margin-bottom: 4px; }
  .entry-description { font-size: 13px; }
  .arrow { top: 12px; right: 10px; }
}
</style>
