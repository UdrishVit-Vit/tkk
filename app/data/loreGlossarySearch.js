const collator = new Intl.Collator('ru')

export function normalizeArchiveText(value) {
  return String(value ?? '')
    .normalize('NFKC')
    .toLocaleLowerCase('ru-RU')
    .replace(/ё/g, 'е')
    .replace(/[’‘ʼ'`«»]/g, '')
    .replace(/[-‐‑‒–—−]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function buildArchiveSearchIndex(terms, { categories, types, sources }) {
  return terms.map(term => {
    const title = normalizeArchiveText(term.term)
    const aliases = (term.aliases || []).map(normalizeArchiveText)
    const metadata = (term.sources || [term.source]).map(id => sources[id]).filter(Boolean)
    const text = normalizeArchiveText([
      title, ...aliases, term.definition,
      categories[term.category]?.title, categories[term.category]?.short,
      types[term.type]?.title, term.attributedTo,
      ...(term.tags || []),
      ...metadata.flatMap(source => [source.mark, source.title, source.attributedTo]),
    ].join(' '))
    return { term, title, aliases, text }
  }).sort((a, b) => collator.compare(a.term.term, b.term.term))
}

export function searchArchive(index, query, direction = 'asc') {
  const needle = normalizeArchiveText(query)
  const tokens = needle.split(' ')
  const buckets = [[], [], [], [], []]
  for (const { term, title, aliases, text } of index) {
    if (!needle || title === needle) buckets[0].push(term)
    else if (title.startsWith(needle)) buckets[1].push(term)
    else if (aliases.some(alias => alias.includes(needle))) buckets[2].push(term)
    else if (tokens.every(token => title.includes(token))) buckets[3].push(term)
    else if (tokens.every(token => text.includes(token))) buckets[4].push(term)
  }
  return buckets.flatMap(bucket => direction === 'desc' ? bucket.reverse() : bucket)
}
