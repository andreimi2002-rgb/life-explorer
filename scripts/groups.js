// Animal groups of the atlas. Each group is one or more iNaturalist taxa.
// kind: 'vertebrate' | 'invertebrate' (shown as two separate sections on the site).
// minObservations: research-grade observations needed in the state.
// limit: keep only the N most prominent species (owner's rule for very large groups: ~20–30).
// withoutTaxonIds: taxa to leave out of the group (e.g. butterflies from "moths").
export const GROUPS = [
  { id: 'mammals', label: 'Mammals', kind: 'vertebrate', inaturalistTaxonIds: [40151], minObservations: 10 },
  { id: 'birds', label: 'Birds', kind: 'vertebrate', inaturalistTaxonIds: [3], minObservations: 10 },
  { id: 'reptiles', label: 'Reptiles', kind: 'vertebrate', inaturalistTaxonIds: [26036], minObservations: 10 },
  { id: 'amphibians', label: 'Amphibians', kind: 'vertebrate', inaturalistTaxonIds: [20978], minObservations: 10 },
  { id: 'fish', label: 'Fish', kind: 'vertebrate', inaturalistTaxonIds: [47178], minObservations: 10 },
  { id: 'sharks-rays', label: 'Sharks and rays', kind: 'vertebrate', inaturalistTaxonIds: [47273], minObservations: 10 },

  { id: 'butterflies', label: 'Butterflies', kind: 'invertebrate', inaturalistTaxonIds: [47224], minObservations: 20, limit: 50 },
  { id: 'moths', label: 'Moths', kind: 'invertebrate', inaturalistTaxonIds: [47157], withoutTaxonIds: [47224], minObservations: 20, limit: 25 },
  { id: 'dragonflies', label: 'Dragonflies and damselflies', kind: 'invertebrate', inaturalistTaxonIds: [47792], minObservations: 20, limit: 40 },
  { id: 'beetles', label: 'Beetles', kind: 'invertebrate', inaturalistTaxonIds: [47208], minObservations: 20, limit: 25 },
  { id: 'bees-wasps-ants', label: 'Bees, wasps and ants', kind: 'invertebrate', inaturalistTaxonIds: [47201], minObservations: 20, limit: 25 },
  { id: 'grasshoppers', label: 'Grasshoppers and crickets', kind: 'invertebrate', inaturalistTaxonIds: [47651], minObservations: 20, limit: 20 },
  { id: 'true-bugs', label: 'True bugs', kind: 'invertebrate', inaturalistTaxonIds: [47744], minObservations: 20, limit: 20 },
  { id: 'mantises-stick-insects', label: 'Mantises and stick insects', kind: 'invertebrate', inaturalistTaxonIds: [48112, 47198], minObservations: 20, limit: 20 },
  { id: 'spiders', label: 'Spiders and scorpions', kind: 'invertebrate', inaturalistTaxonIds: [47118, 48894], minObservations: 20, limit: 25 },
  { id: 'crabs-shrimp', label: 'Crabs, lobsters and shrimp', kind: 'invertebrate', inaturalistTaxonIds: [47186], minObservations: 20, limit: 30 },
  { id: 'snails-slugs', label: 'Snails and slugs', kind: 'invertebrate', inaturalistTaxonIds: [47114], minObservations: 20, limit: 30 },
  { id: 'clams-oysters', label: 'Clams, oysters and scallops', kind: 'invertebrate', inaturalistTaxonIds: [47584], minObservations: 20, limit: 20 },
  { id: 'octopus-squid', label: 'Octopuses and squid', kind: 'invertebrate', inaturalistTaxonIds: [47459], minObservations: 20, limit: 20 },
  { id: 'corals-anemones', label: 'Corals and sea anemones', kind: 'invertebrate', inaturalistTaxonIds: [47533], minObservations: 20, limit: 25 },
  { id: 'jellyfish', label: 'Jellyfish and relatives', kind: 'invertebrate', inaturalistTaxonIds: [48332, 48921], minObservations: 20, limit: 20 },
  { id: 'sea-stars-urchins', label: 'Sea stars and urchins', kind: 'invertebrate', inaturalistTaxonIds: [47549], minObservations: 20, limit: 20 },

  // Minor groups (owner rule, 2026-11-29): at most 10 species, or 5 where few species qualify.
  { id: 'flies-mosquitoes', label: 'Flies and mosquitoes', kind: 'invertebrate', inaturalistTaxonIds: [47822], minObservations: 20, limit: 10, sparseLimit: 5 },
  { id: 'horseshoe-crabs-myriapods', label: 'Horseshoe crabs, centipedes and millipedes', kind: 'invertebrate', inaturalistTaxonIds: [326110, 49556, 47735], minObservations: 20, limit: 10, sparseLimit: 5 },
  { id: 'ticks', label: 'Ticks', kind: 'invertebrate', inaturalistTaxonIds: [51672], minObservations: 20, limit: 10, sparseLimit: 5 },
  { id: 'worms-leeches', label: 'Worms and leeches', kind: 'invertebrate', inaturalistTaxonIds: [47491], minObservations: 20, limit: 10, sparseLimit: 5 },
  { id: 'sponges', label: 'Sponges', kind: 'invertebrate', inaturalistTaxonIds: [48824], minObservations: 20, limit: 10, sparseLimit: 5 },
  { id: 'comb-jellies', label: 'Comb jellies', kind: 'invertebrate', inaturalistTaxonIds: [51508], minObservations: 20, limit: 10, sparseLimit: 5 },
  { id: 'lacewings-antlions', label: 'Lacewings and antlions', kind: 'invertebrate', inaturalistTaxonIds: [48763], minObservations: 20, limit: 10, sparseLimit: 5 },
  { id: 'cockroaches-termites', label: 'Cockroaches and termites', kind: 'invertebrate', inaturalistTaxonIds: [81769], minObservations: 20, limit: 10, sparseLimit: 5 },
  { id: 'mayflies', label: 'Mayflies', kind: 'invertebrate', inaturalistTaxonIds: [48011], minObservations: 20, limit: 10, sparseLimit: 5 },
  { id: 'earwigs', label: 'Earwigs', kind: 'invertebrate', inaturalistTaxonIds: [47793], minObservations: 20, limit: 10, sparseLimit: 5 },
  { id: 'sea-squirts', label: 'Sea squirts', kind: 'invertebrate', inaturalistTaxonIds: [47811], minObservations: 20, limit: 10, sparseLimit: 5 },
]

export const KINDS = [
  { id: 'vertebrate', label: 'Vertebrates' },
  { id: 'invertebrate', label: 'Invertebrates' },
]
