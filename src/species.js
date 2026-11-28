// Species groups, labels and helpers shared by the species pages.
export const GROUP_ICONS = {
  mammals: '🦌',
  birds: '🐦',
  reptiles: '🐊',
  amphibians: '🐸',
  fish: '🐟',
  'sharks-rays': '🦈',
}

export const IUCN_LABELS = {
  LC: 'Least Concern', NT: 'Near Threatened', VU: 'Vulnerable', EN: 'Endangered',
  CR: 'Critically Endangered', EW: 'Extinct in the Wild', EX: 'Extinct', DD: 'Data Deficient',
}

/** Families (or orders) as groups, ordered by their best-known member. */
export function groupBy(items, key) {
  const map = new Map()
  for (const item of items) {
    const value = item[key]
    const id = value?.name || 'Other'
    if (!map.has(id)) map.set(id, { id, name: value?.name || 'Other', common: value?.common || '', items: [] })
    map.get(id).items.push(item)
  }
  return [...map.values()]
    .map((entry) => ({ ...entry, items: entry.items.sort((a, b) => b.prominence - a.prominence) }))
    .sort((a, b) => b.items[0].prominence - a.items[0].prominence)
}
