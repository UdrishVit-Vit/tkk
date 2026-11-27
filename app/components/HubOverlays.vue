<script setup>
import { DND55E_SPELL_BOOKMARK_STORE, useThreadBookmarks } from '~/composables/useThreadBookmarks.js'
import { fractalWeavePreview } from '~/data/fractalWeave.js'
const props = defineProps(['vm', 'state', 'pilot', 'livingHub'])
const motion = defineModel('motion', { type: String })
const emit = defineEmits(['close', 'stop'])
const { themes, setTheme } = useKnotTheme()
const searchOpen = computed({
  get: () => props.pilot && props.state.overlay === 'search',
  set: open => { if (!open) emit('close') },
})
const themeOptions = ref(null)
function chooseTheme(id) {
  if (props.pilot) {
    setTheme(id)
    emit('close')
  } else {
    props.state.theme = id
  }
}
const { bookmarks, load: loadSpellBookmarks } = useThreadBookmarks(DND55E_SPELL_BOOKMARK_STORE)
const { bookmarks: rules2014, load: loadRules2014 } = useRuleBookmarks5e()
const searchInput = ref(null)
const ruleLinks = computed(() => rules2014.value.filter(item => typeof item.path === 'string' && item.path.startsWith('/dnd5e/')))
function loadReferenceBookmarks() {
  loadSpellBookmarks()
  loadRules2014()
}
const spellLinks = computed(() => bookmarks.value.flatMap((item) => {
  const spell = new URLSearchParams(item.query).get('spell')
  return spell ? [{ key: item.key, title: item.title, to: { path: '/dnd55e/spells', query: { spell } } }] : []
}))

watch(() => props.state.overlay, (overlay) => {
  if (overlay === 'bookmarks') loadReferenceBookmarks()
  if (overlay === 'search' && !props.pilot) searchInput.value?.focus()
  if (overlay === 'theme' && props.pilot) themeOptions.value?.querySelector('[aria-pressed="true"]')?.focus()
}, { flush: 'post' })
onMounted(() => {
  if (props.state.overlay === 'bookmarks') loadReferenceBookmarks()
  if (props.state.overlay === 'search' && !props.pilot) searchInput.value?.focus()
})

function stop(e) { e?.stopPropagation?.() }
</script>

<template>
  <div v-if="state.overlay && state.overlay !== 'search'" class="overlay-backdrop" @click="emit('close')" />

  <UModal
    v-if="pilot"
    v-model:open="searchOpen"
    title="Поиск по Узлу Узлов"
    :close="{ 'aria-label': 'Закрыть поиск' }"
    :ui="{ content: 'tkk-search-dialog', overlay: 'tkk-search-scrim', body: 'p-3 sm:p-4' }"
  >
    <template #body>
      <UInput
        v-model="state.query"
        type="search"
        aria-label="Поиск по Узлу Узлов"
        placeholder="Искать нить, узел, фракцию…"
        class="tkk-search-field w-full"
        autofocus
      />
      <div class="search-results">
        <button v-for="(result, index) in vm.results" :key="index" type="button" class="search-row ds-control" @click="result.onClick()">
          <span class="search-label text-left">{{ result.label }}</span>
          <span class="search-sys">{{ result.sys }}</span>
        </button>
        <div v-if="vm.noResults" class="search-empty ds-empty" role="status">Ничего не найдено</div>
      </div>
    </template>
  </UModal>

  <div v-else-if="state.overlay === 'search'" class="search-backdrop" @click="emit('close')">
    <div class="search-modal" @click="stop">
      <div class="search-head">
        <UiActionIcon name="search" />
        <input
          ref="searchInput"
          :value="state.query"
          type="search"
          aria-label="Поиск по Узлу Узлов"
          placeholder="Искать нить, узел, фракцию…"
          class="search-input ds-control"
          @input="state.query = $event.target.value"
        >
        <span class="search-esc">esc</span>
      </div>
      <div class="search-results">
        <button v-for="(r, i) in vm.results" :key="i" type="button" class="search-row ds-control" @click="r.onClick()">
          <svg viewBox="-50 -50 100 100" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.8" style="color:rgba(200,210,240,.5);flex:none"><ellipse rx="36" ry="15"/><ellipse rx="36" ry="15" transform="rotate(90)"/></svg>
          <span class="search-label">{{ r.label }}</span>
          <span class="search-sys">{{ r.sys }}</span>
        </button>
        <div v-if="vm.noResults" class="search-empty ds-empty" role="status">Ничего не найдено</div>
      </div>
    </div>
  </div>

  <div v-if="state.overlay === 'bookmarks'" class="pop" style="top:130px" @click="stop">
    <div class="pop-title">Сохранённые нити</div>
    <div v-if="vm.hasBookmarks || spellLinks.length || ruleLinks.length" class="pop-list">
      <div v-for="(b, i) in vm.bookmarks" :key="i" class="pop-row"><span style="color:rgba(200,210,240,.5)">◦</span>{{ b }}</div>
      <NuxtLink v-for="item in spellLinks" :key="item.key" :to="item.to" class="pop-row ds-control" @click="emit('close')">
        <UiActionIcon name="bookmark" /> <span>{{ item.title }} <small>· D&D 2024</small></span>
      </NuxtLink>
      <NuxtLink v-for="item in ruleLinks" :key="item.path" :to="item.path" class="pop-row ds-control" @click="emit('close')">
        <UiActionIcon name="bookmark" /> <span>{{ item.title }} <small>· D&D 2014</small></span>
      </NuxtLink>
    </div>
    <div v-else class="pop-empty ds-empty">Пока нет сохранённых нитей</div>
  </div>

  <div v-if="state.overlay === 'social'" class="pop" style="top:176px" @click="stop">
    <div class="pop-title">Сообщество</div>
    <div class="pop-list" style="gap:2px">
      <a v-for="(s, i) in vm.socials" :key="i" href="#" class="pop-social-row" @click="stop">
        <span class="pop-dot" :style="{ background: s.dot, boxShadow: '0 0 8px '+s.dot }" />
        <span style="font-family:'Cormorant Garamond',serif;font-size:18px">{{ s.name }}</span>
        <span class="pop-handle">{{ s.handle }}</span>
      </a>
    </div>
  </div>

  <div v-if="state.overlay === 'theme'" class="pop" style="top:222px" @click="stop">
    <div class="pop-title">Оформление</div>
    <div ref="themeOptions" class="theme-grid">
      <component :is="pilot ? 'button' : 'div'" v-for="theme in themes" :key="theme.id" class="swatch" :type="pilot ? 'button' : undefined" :aria-pressed="pilot ? state.theme === theme.id : undefined" @click="chooseTheme(theme.id)">
        <div class="swatch-preview" :style="{ background: pilot ? fractalWeavePreview(theme.id) : theme.preview }" :class="{ active: state.theme === theme.id }" />
        <div class="swatch-label">{{ theme.name }}</div>
      </component>
    </div>
    <label v-if="livingHub" class="living-motion-setting">
      <span>Движение нитей</span>
      <select v-model="motion" class="ds-control">
        <option value="full">Обычное</option>
        <option value="low">Слабое</option>
        <option value="off">Статичное</option>
      </select>
    </label>
  </div>

  <div v-if="state.overlay === 'systems'" class="pop" style="top:268px" @click="stop">
    <div class="pop-title">Сменить систему</div>
    <div class="pop-list" style="gap:2px">
      <div v-for="(s, i) in vm.systemList" :key="i" class="pop-social-row" style="cursor:pointer" @click="s.onClick()">
        <svg viewBox="-50 -50 100 100" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.8" style="color:rgba(200,210,240,.55);flex:none"><ellipse rx="36" ry="15"/><ellipse rx="36" ry="15" transform="rotate(45)"/><ellipse rx="36" ry="15" transform="rotate(90)"/></svg>
        <span style="font-family:'Cormorant Garamond',serif;font-size:18px;color:rgba(var(--theme-heading-rgb),.9)">{{ s.name }}</span>
        <span class="pop-handle" style="letter-spacing:.24em">{{ s.tag }}</span>
      </div>
    </div>
  </div>

  <div v-if="state.overlay === 'auth'" class="pop" style="bottom:20px;top:auto;width:280px" @click="stop">
    <div v-if="state.authed" style="text-align:center;padding:6px 0">
      <div style="font-family:'Cormorant Garamond',serif;font-size:24px;color:rgba(var(--theme-heading-rgb),.95)">Вплетён</div>
      <div style="font-family:'Hanken Grotesk';font-size:11px;color:rgba(var(--theme-text-rgb),.5);margin-top:6px">странник@tkk.club</div>
      <div class="auth-btn" @click="state.authed = false">выйти</div>
    </div>
    <div v-else>
      <div class="pop-title">Войти в плетение</div>
      <input placeholder="имя странника" class="auth-input">
      <input type="password" placeholder="ключ" class="auth-input">
      <div class="auth-submit" @click="state.authed = true">войти</div>
      <div class="auth-new">завязать новый узел →</div>
    </div>
  </div>
</template>

<style scoped>
.theme-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:10px}
.overlay-backdrop{position:absolute;inset:0;z-index:65}
.search-backdrop{position:absolute;inset:0;z-index:80;background:rgba(4,5,8,.6);backdrop-filter:blur(6px);display:flex;justify-content:center;padding-top:16vh;animation:riseIn .3s ease both}
.search-modal{width:560px;max-width:90vw;height:fit-content;background:rgba(11,12,17,.92);border:1px solid rgba(var(--theme-contrast-rgb),.1);border-radius:18px;overflow:hidden;animation:popIn .35s cubic-bezier(.2,.8,.2,1) both}
.search-head{display:flex;align-items:center;gap:14px;padding:20px 24px;border-bottom:1px solid rgba(var(--theme-contrast-rgb),.07)}
.search-input{flex:1;background:none;border:none;outline:none;color:rgba(var(--theme-heading-rgb),.95);font-family:'Cormorant Garamond',serif;font-size:22px;letter-spacing:.02em}
.search-esc{font-size:10px;letter-spacing:.2em;text-transform:uppercase;color:rgba(var(--theme-text-rgb),.35);border:1px solid rgba(var(--theme-contrast-rgb),.12);border-radius:6px;padding:4px 7px}
.search-results{max-height:46vh;overflow-y:auto;padding:8px}
.search-row{display:flex;align-items:center;gap:14px;padding:12px 16px;border-radius:11px;cursor:pointer;transition:background .2s}
.search-row:hover{background:rgba(var(--theme-contrast-rgb),.05)}
.search-label{font-family:'Cormorant Garamond',serif;font-size:18px;color:rgba(var(--theme-heading-rgb),.92)}
.search-sys{margin-left:auto;font-family:'Hanken Grotesk';font-size:9px;letter-spacing:.26em;text-transform:uppercase;color:rgba(var(--theme-text-rgb),.4)}
.search-empty{text-align:center;padding:34px;font-family:'Cormorant Garamond',serif;font-style:italic;font-size:17px;color:rgba(var(--theme-text-rgb),.4)}

.pop{position:absolute;left:84px;z-index:70;width:248px;background:rgba(11,12,17,.94);border:1px solid rgba(var(--theme-contrast-rgb),.1);border-radius:16px;padding:18px;backdrop-filter:blur(16px);box-shadow:0 24px 60px rgba(0,0,0,.5);animation:popIn .3s cubic-bezier(.2,.8,.2,1) both}
.pop-title{font-family:'Hanken Grotesk';font-size:10px;letter-spacing:.28em;text-transform:uppercase;color:rgba(var(--theme-text-rgb),.5);margin-bottom:4px}
.pop-list{display:flex;flex-direction:column;gap:4px;margin-top:6px}
.pop-row{display:flex;align-items:center;gap:11px;padding:10px 12px;border-radius:9px;font-family:'Cormorant Garamond',serif;font-size:17px;color:rgba(var(--theme-heading-rgb),.88)}
.pop-row:hover{background:rgba(var(--theme-contrast-rgb),.05)}
.pop-empty{padding:22px 8px;font-family:'Cormorant Garamond',serif;font-style:italic;font-size:16px;color:rgba(var(--theme-text-rgb),.42);text-align:center;line-height:1.5}
.pop-social-row{display:flex;align-items:center;gap:13px;padding:11px 12px;border-radius:9px;text-decoration:none;color:rgba(var(--theme-heading-rgb),.85)}
.pop-social-row:hover{background:rgba(var(--theme-contrast-rgb),.05)}
.pop-dot{width:7px;height:7px;border-radius:50%}
.pop-handle{margin-left:auto;font-family:'Hanken Grotesk';font-size:11px;color:rgba(var(--theme-text-rgb),.4)}

.swatch{flex:1;cursor:pointer;padding:7px;border-radius:11px;transition:all .2s;border:1px solid rgba(var(--theme-contrast-rgb),.08)}
.swatch-preview{height:42px;border-radius:8px}
.swatch-preview.active{outline:2px solid rgba(196,208,240,.5)}
.swatch-label{font-family:'Hanken Grotesk';font-size:10px;letter-spacing:.22em;text-transform:uppercase;margin-top:8px;text-align:center;color:rgba(var(--theme-text-rgb),.8)}

.auth-input{width:100%;margin-top:9px;padding:12px 14px;background:rgba(var(--theme-contrast-rgb),.03);border:1px solid rgba(var(--theme-contrast-rgb),.1);border-radius:10px;outline:none;color:rgba(var(--theme-heading-rgb),.95);font-family:'Cormorant Garamond',serif;font-size:17px}
.auth-btn{margin-top:16px;padding:11px;border:1px solid rgba(var(--theme-contrast-rgb),.12);border-radius:10px;cursor:pointer;font-family:'Hanken Grotesk';font-size:10px;letter-spacing:.22em;text-transform:uppercase;color:rgba(var(--theme-text-rgb),.7)}
.auth-btn:hover{background:rgba(var(--theme-contrast-rgb),.05)}
.auth-submit{margin-top:12px;padding:13px;border-radius:11px;text-align:center;cursor:pointer;background:rgba(230,235,252,.92);color:#0a0b10;font-family:'Hanken Grotesk';font-size:11px;letter-spacing:.22em;text-transform:uppercase;font-weight:600}
.auth-submit:hover{background:rgba(var(--theme-contrast-rgb),1)}
.auth-new{text-align:center;margin-top:12px;font-family:'Cormorant Garamond',serif;font-style:italic;font-size:15px;color:rgba(var(--theme-text-rgb),.5);cursor:pointer}
@media (max-width:760px){
  .overlay-backdrop{position:fixed;z-index:105;background:rgba(0,0,0,.42);backdrop-filter:blur(4px)}
  .search-backdrop{position:fixed;z-index:110;align-items:flex-start;padding:calc(72px + env(safe-area-inset-top)) 12px calc(88px + env(safe-area-inset-bottom))}
  .search-modal{width:100%;max-width:none;max-height:calc(100dvh - 174px);border-radius:17px;background:rgba(var(--theme-surface-rgb),.97)}
  .search-head{gap:10px;padding:15px 16px}
  .search-input{min-width:0;font-size:18px}
  .search-esc{display:none}
  .search-results{max-height:calc(100dvh - 242px)}
  .search-row{gap:10px;padding:12px 9px}
  .search-label{font-size:16px}
  .search-sys{font-size:7px;letter-spacing:.12em}
  .pop{position:fixed;top:auto!important;right:12px;bottom:calc(88px + env(safe-area-inset-bottom))!important;left:12px;z-index:110;width:auto!important;max-height:calc(100dvh - 116px);overflow-y:auto;border-radius:18px;padding:16px;background:rgba(var(--theme-surface-rgb),.97)}
}
  .search-row{width:100%;text-align:left}
  .search-empty.ds-empty,.pop-empty.ds-empty{color:var(--ds-muted-text);font:500 .875rem/1.5 var(--ds-sans)}
</style>
