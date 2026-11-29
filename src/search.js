// Local search over the snapshot index (parks now, species from M3).

export function normalizeText(value) {
  return String(value || '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function scoreItem(item, terms, phrase) {
  const name = item._name || (item._name = normalizeText(item.name))
  const extra = item._extra || (item._extra = normalizeText([item.scientificName, item.detail].filter(Boolean).join(' ')))
  if (name === phrase) return 100
  const words = name.split(' ')
  let score = 0
  for (const term of terms) {
    if (words.includes(term)) score += 10
    else if (words.some((word) => word.startsWith(term))) score += 6
    else if (name.includes(term)) score += 3
    else if (extra.includes(term)) score += 1
    else return 0
  }
  if (name.startsWith(phrase)) score += 15
  return score
}

/** Ranked matches; every word typed must appear somewhere. */
export function searchItems(items, query, limit = 8) {
  const phrase = normalizeText(query)
  if (phrase.length < 2) return []
  const terms = phrase.split(' ')
  return items
    .map((item) => ({ item, score: scoreItem(item, terms, phrase) }))
    .filter((result) => result.score > 0)
    .sort((a, b) => b.score - a.score || a.item.name.length - b.item.name.length)
    .slice(0, limit)
    .map((result) => result.item)
}

export function itemUrl(item) {
  return item.kind === 'species' ? `/species/${item.slug}` : `/parks/${item.slug}`
}
