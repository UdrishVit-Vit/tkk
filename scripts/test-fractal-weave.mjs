
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { test } from 'node:test'
import { FRACTAL_WEAVE_THEMES, colorChannels, fractalWeaveMapColors, fractalWeaveStyle, isFractalWeaveRoute } from '../app/data/fractalWeave.js'

function luminance(value) {
  const weights = [0.2126, 0.7152, 0.0722]
  return colorChannels(value).split(',').reduce((sum, value, index) => {
    const srgb = Number(value) / 255
    const channel = srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4
    return sum + weights[index] * channel
  }, 0)
}

function contrast(foreground, background) {
  const colors = [luminance(foreground), luminance(background)]
  return (Math.max(...colors) + 0.05) / (Math.min(...colors) + 0.05)
}

const backgrounds = ['canvas', 'surface', 'elevated', 'interactive', 'overlay', 'hover', 'active', 'selected']
const textRoles = ['text', 'secondary', 'muted', 'accentStrong', 'success', 'warning', 'danger']
const checks = [
  ...backgrounds.flatMap(background => [
    ...textRoles.map(foreground => ({ foreground, background, minimum: 4.5 })),
    { foreground: 'text', background, minimum: 3, use: 'large text' },
    { foreground: 'focus', background, minimum: 3 },
    { foreground: 'borderStrong', background, minimum: 3 },
    { foreground: 'accent', background, minimum: 3, use: 'non-text control indicator' },
  ]),
  { foreground: 'accentContrast', background: 'accent', minimum: 4.5, use: 'filled control label' },
  { foreground: 'canvas', background: 'accentStrong', minimum: 4.5, use: 'Nuxt UI primary label' },
]

const report = {
  standard: 'WCAG 2.2 AA',
  scope: 'Opaque semantic token pairs used by the pilot. This does not measure images, antialiasing or composited legacy styles.',
  source: 'https://www.w3.org/TR/WCAG22/',
  adjustments: [
    { theme: 'manu', role: 'muted', design: '#526780', implemented: '#50657E', reason: 'Reach 4.5:1 against Elevated.' },
    { theme: 'shamas', role: 'accentStrong', implemented: '#9D3823', reason: 'Use Accent Strong for text links and Nuxt UI primary because Accent can fall below 4.5:1 on darker paper surfaces.' },
  ],
  themes: {},
}

test('Fractal Weave includes only the pilot Lore indexes and archive entry routes', () => {
  for (const path of ['/lore', '/lore/history', '/lore/glossary', '/lore/glossary/azrak', '/lore/shards/']) assert.ok(isFractalWeaveRoute(path), path)
  for (const path of ['/lore/history/epoha-sveta', '/lore/glossary/azrak/extra', '/lore/calendar', '/dnd5e', '/dnd55e', '/pf2e']) {
    assert.equal(isFractalWeaveRoute(path), false, path)
  }
})

for (const [theme, palette] of Object.entries(FRACTAL_WEAVE_THEMES)) {
  const results = checks.map(check => {
    const ratio = contrast(palette[check.foreground], palette[check.background])
    return { ...check, colors: [palette[check.foreground], palette[check.background]], ratio: Number(ratio.toFixed(4)), passed: ratio >= check.minimum }
  })
  report.themes[theme] = { passed: results.every(result => result.passed), checks: results }
  test(`${theme}: semantic contrast and SSR/map colour agreement`, () => {
    assert.deepEqual(results.filter(result => !result.passed), [])
    const style = fractalWeaveStyle(palette).split(';')
    assert.ok(style.includes(`--theme-canvas:${palette.canvas}`))
    assert.ok(style.includes(`--theme-thread-rgb:${colorChannels(palette.thread)}`))
    assert.ok(style.includes(`color-scheme:${palette.scheme}`))
    const map = fractalWeaveMapColors(palette)
    assert.equal(map.bg, palette.canvas)
    assert.equal(map.thread, `rgba(${colorChannels(palette.thread)},`)
    assert.equal(map.ink, `rgba(${colorChannels(palette.text)},`)
  })
}

if (process.argv.includes('--report')) {
  const directory = new URL('../reports/foundation-07/07.2-design-tokens/', import.meta.url)
  mkdirSync(directory, { recursive: true })
  writeFileSync(new URL('CONTRAST-REPORT.json', directory), JSON.stringify(report, null, 2) + '\n')
}
