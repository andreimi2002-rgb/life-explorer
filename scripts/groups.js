// Animal groups of the atlas. Each group is an iNaturalist taxon.
// minObservations: research-grade observations needed in the state.
// limit: keep only the N most prominent species (for very large groups).
export const GROUPS = [
  { id: 'mammals', label: 'Mammals', inaturalistTaxonId: 40151, minObservations: 10 },
  { id: 'birds', label: 'Birds', inaturalistTaxonId: 3, minObservations: 10 },
  { id: 'reptiles', label: 'Reptiles', inaturalistTaxonId: 26036, minObservations: 10 },
  { id: 'amphibians', label: 'Amphibians', inaturalistTaxonId: 20978, minObservations: 10 },
  { id: 'fish', label: 'Fish', inaturalistTaxonId: 47178, minObservations: 10 },
  { id: 'sharks-rays', label: 'Sharks and rays', inaturalistTaxonId: 47273, minObservations: 10 },
]
