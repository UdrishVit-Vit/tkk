// The knowledge archive shares the pilot roles on the glossary index and its entry routes.
const LORE_PILOT_PATHS = new Set(['/lore', '/lore/history', '/lore/glossary', '/lore/shards'])

export function isFractalWeaveRoute(path) {
  const pathname = path.replace(/\/$/, '')
  return LORE_PILOT_PATHS.has(pathname) || /^\/lore\/glossary\/[^/]+$/.test(pathname)
}

const themes = {
  void: {
    scheme: 'dark', canvas: '#0B0C12', surface: '#161923', elevated: '#292D39',
    interactive: '#1D202C', overlay: '#222633',
    text: '#E8E8EF', secondary: '#D0D2DE', muted: '#B8BBC9',
    accent: '#D6AA60', accentStrong: '#F4E0AA', accentContrast: '#0B0C12',
    thread: '#758097', border: '#444A59', borderStrong: '#828A9E', focus: '#F4D185',
    hover: '#2C3040', active: '#373C4D', selected: '#373143', disabled: '#282B35',
    success: '#A6D7AC', warning: '#F4CE75', danger: '#FFB4AF',
  },
  shamas: {
    scheme: 'dark', canvas: '#180E0B', surface: '#251813', elevated: '#3A271F',
    interactive: '#302019', overlay: '#32221A',
    text: '#FAEADF', secondary: '#E6CCBC', muted: '#CCAB99',
    accent: '#E5A677', accentStrong: '#FAD2AE', accentContrast: '#211109',
    thread: '#99664C', border: '#604337', borderStrong: '#A57962', focus: '#FFD5AA',
    hover: '#3B281F', active: '#4A3024', selected: '#493027', disabled: '#31241F',
    success: '#BBD6A3', warning: '#F3C983', danger: '#FFB9AC',
  },
  manu: {
    scheme: 'dark', canvas: '#1A232D', surface: '#222D38', elevated: '#344351',
    interactive: '#293644', overlay: '#2D3A48',
    text: '#EDF3F8', secondary: '#D8E4EC', muted: '#B7CADB',
    accent: '#B1CBDF', accentStrong: '#E0F0FB', accentContrast: '#14212C',
    thread: '#7E97AC', border: '#4B5D70', borderStrong: '#849BAF', focus: '#C7E7FF',
    hover: '#314356', active: '#3A4F62', selected: '#384B60', disabled: '#2D3944',
    success: '#B5DEC7', warning: '#EBD19B', danger: '#FFBAC2',
  },
  madness: {
    scheme: 'dark', canvas: '#181329', surface: '#251E3B', elevated: '#382C51',
    interactive: '#2C2345', overlay: '#302645',
    text: '#F1EAFB', secondary: '#DCCEEB', muted: '#C4B4DD',
    accent: '#B89AF4', accentStrong: '#D5C1F8', accentContrast: '#181329',
    thread: '#9B7CD6', border: '#54456E', borderStrong: '#9B86B5', focus: '#E2C4FD',
    hover: '#392D53', active: '#443661', selected: '#41315F', disabled: '#322A43',
    success: '#A6D9B9', warning: '#F2D188', danger: '#FFB5CE',
  },
}

export const FRACTAL_WEAVE_THEMES = Object.freeze(themes)

export function colorChannels(hex) {
  return hex.slice(1).match(/.{2}/g).map(channel => Number.parseInt(channel, 16)).join(',')
}

export function fractalWeaveStyle(palette) {
  const properties = Object.entries(palette).flatMap(([role, value]) => {
    if (role === 'scheme') return [`color-scheme:${value}`]
    const name = `--theme-${role.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)}`
    const rgb = ['surface', 'text', 'accent', 'accentStrong', 'thread'].includes(role)
    return rgb ? [`${name}:${value}`, `${name}-rgb:${colorChannels(value)}`] : [`${name}:${value}`]
  })
  return properties.join(';')
}

export function fractalWeaveMapColors(palette) {
  const thread = colorChannels(palette.thread)
  return {
    bg: palette.canvas,
    ink: `rgba(${colorChannels(palette.text)},`,
    glow: `rgba(${colorChannels(palette.accent)},`,
    thread: `rgba(${thread},`,
    ring: `rgba(${thread},0.5)`,
    hi: colorChannels(palette.accentStrong),
    disc: colorChannels(palette.canvas),
    labelShadow: `0 1px 2px ${palette.canvas}, 0 0 8px ${palette.canvas}`,
    subShadow: `0 1px 2px ${palette.canvas}`,
  }
}

export function fractalWeavePreview(id) {
  const { surface, canvas, elevated } = FRACTAL_WEAVE_THEMES[id]
  return `radial-gradient(120% 120% at 50% 24%, ${surface}, ${canvas} 55%, ${elevated})`
}
