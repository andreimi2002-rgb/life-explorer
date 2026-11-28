// Interface text, by key. English first; a Romanian dictionary can be added
// later without touching the pages. Proper names (parks, species, agencies)
// are data, not interface text, and are never translated here.

const en = {
  'nav.states': 'States',
  'nav.parks': 'Parks',
  'nav.species': 'Species',
  'nav.sources': 'Sources',
  'nav.menu': 'Main navigation',

  'home.kicker': 'A field atlas of American wildlife',
  'home.title.before': 'Find the wild side',
  'home.title.em': 'of America.',
  'home.lead':
    'Discover the animals of the United States and the parks where you can see them: from alligators in the Everglades to manatees in winter springs.',
  'home.cta.state': 'Explore {state}',
  'home.cta.sources': 'How the data is gathered',
  'home.statesTitle': 'Choose a state',
  'home.statesLead': 'We are building the atlas one state at a time, starting with {state}.',
  'home.howTitle': 'Two sections, one connection',
  'home.how.species.title': 'Species',
  'home.how.species.text':
    'Mammals, birds, reptiles, amphibians, fish and well-known invertebrates. Each one with a verified photo, a description and its conservation status.',
  'home.how.parks.title': 'Parks',
  'home.how.parks.text':
    'National parks, preserves, seashores, wildlife refuges, forests and state parks, mapped and described.',
  'home.how.link.title': 'Where to see them',
  'home.how.link.text':
    'Every species shows the parks where it is observed and the best months to look for it. Every park shows the animals that live there.',

  'state.active': 'Available',
  'state.planned': 'Coming later',
  'state.notFound': 'We could not find this state.',
  'state.plannedTitle': '{state} is coming later',
  'state.plannedText':
    'The atlas is built one state at a time. {state} will be added after the first states are complete.',
  'state.kicker': 'State field guide',
  'state.parksTitle': 'Parks and protected areas',
  'state.lead': 'The parks, preserves and refuges of {state}, and the wildlife you can find in them.',
  'state.statParks': 'parks in the atlas',
  'state.featured': 'Featured parks',
  'state.statSpecies': 'animal species',
  'state.topSpecies': 'Best-known animals',
  'state.viewAll': 'See all',
  'state.protectedTitle': 'Protected and threatened',
  'state.protectedLead': 'Listed under the U.S. Endangered Species Act or as Vulnerable or worse by the IUCN.',
  'state.invasiveTitle': 'Introduced and invasive',
  'state.invasiveLead': 'Species brought here by people. Many, like the Burmese python, harm native wildlife.',
  'state.parksPending':
    'Park data for {state} is being prepared: national parks, preserves, seashores, wildlife refuges, national forests and state parks.',
  'state.speciesTitle': 'Wildlife',
  'state.speciesPending':
    'Species data for {state} is being prepared from research-grade observations, with verified photos and descriptions.',
  'state.viewParks': 'Browse parks',
  'state.viewSpecies': 'Browse species',

  'parks.title': 'Parks in {state}',
  'parks.pending': 'The park list is being prepared. It will include filters by type, county and activity, plus a map view.',
  'species.title': 'Species',
  'species.pending':
    'The species list is being prepared. It will include filters by group, conservation status, native or invasive, and park.',
  'park.pending': 'This park page is not available yet.',
  'speciesPage.pending': 'This species page is not available yet.',

  'pending.badge': 'In preparation',
  'common.loading': 'Loading…',

  'group.mammals': 'Mammals',
  'group.birds': 'Birds',
  'group.reptiles': 'Reptiles',
  'group.amphibians': 'Amphibians',
  'group.fish': 'Fish',
  'group.sharks-rays': 'Sharks and rays',

  'species.titleState': 'Wildlife of {state}',
  'species.lead': 'Mammals, birds, reptiles, amphibians and fish with verified photos and descriptions. The best-known animals come first.',
  'species.filterGroup': 'Filter by group',
  'species.filterNamePlaceholder': 'e.g. heron',
  'species.filterOrigin': 'Origin',
  'species.originAll': 'All',
  'species.filterThreatened': 'Threatened (not introduced)',
  'species.filterDangerous': 'Potentially dangerous',
  'species.view.list': 'Best known',
  'species.view.family': 'By family',
  'species.view.tree': 'Tree',
  'species.count': '{n} species',
  'species.sort': 'Sort:',
  'species.sortKnown': 'Best known first',
  'species.sortAz': 'A–Z',
  'species.showMore': 'Show {n} more',
  'species.none': 'No species match these filters.',
  'species.dataNote': 'Species with at least 10 research-grade iNaturalist observations in the state, a verified Wikipedia article and an open-licence photo. Snapshot from {date}.',
  'species.native': 'Native',
  'species.endemic': 'Endemic',
  'species.introduced': 'Introduced',
  'species.originUnknown': 'Not recorded',
  'species.dangerous': 'Potentially dangerous',
  'species.esaTitle': 'U.S. Endangered Species Act',
  'species.iucnTitle': 'IUCN Red List',

  'speciesPage.whereTitle': 'Where to see it',
  'speciesPage.wherePending': 'The parks where this animal is observed, with the best months to look for it, are being prepared.',
  'speciesPage.fieldCard': 'Field card',
  'speciesPage.observations': 'Observations',
  'speciesPage.observationsValue': '{n} research-grade in {state}',
  'speciesPage.origin': 'Origin',
  'speciesPage.status': 'Conservation status',
  'speciesPage.notAssessed': 'Not assessed',
  'speciesPage.notListed': 'Not listed',
  'speciesPage.esa': 'U.S. ESA',
  'speciesPage.stateList': 'State list',
  'speciesPage.statusSource': 'Source: iNaturalist (IUCN Red List, U.S. Fish & Wildlife Service, state agencies).',
  'taxon.class': 'Class',
  'taxon.order': 'Order',
  'taxon.family': 'Family',
  'taxon.genus': 'Genus',

  'search.label': 'Search parks and animals',
  'search.placeholder': 'Search parks, animals…',
  'search.placeholderHero': 'Search a park or an animal, e.g. Everglades',
  'search.loading': 'Loading the index…',
  'search.none': 'Nothing found.',
  'search.kind.park': 'Park',
  'search.kind.species': 'Animal',

  'parkType.national-park': 'National parks',
  'parkType.national-preserve': 'National preserves',
  'parkType.national-seashore': 'National seashores',
  'parkType.national-wildlife-refuge': 'Wildlife refuges',
  'parkType.national-forest': 'National forests',
  'parkType.state-park': 'State parks',

  'parks.lead': 'National parks, preserves, seashores, wildlife refuges, national forests and state parks. Filter them, or switch to the map.',
  'parks.filterType': 'Filter by type',
  'parks.allTypes': 'All',
  'parks.filterName': 'Name',
  'parks.filterNamePlaceholder': 'e.g. springs',
  'parks.filterCounty': 'County',
  'parks.allCounties': 'All counties',
  'parks.view': 'View',
  'parks.viewList': 'List',
  'parks.viewMap': 'Map',
  'parks.count': '{n} parks',
  'parks.none': 'No park matches these filters.',
  'parks.mapLabel': 'Map of parks in {state}',
  'parks.dataNote': 'Boundaries and areas: PAD-US 4.1 (USGS). Data snapshot from {date}.',

  'park.about': 'About',
  'park.mapTitle': 'Boundary',
  'park.mapLabel': 'Map of {name}',
  'park.boundaryNote': 'Boundary: PAD-US 4.1 (USGS), simplified for the web. Map tiles: OpenFreeMap, © OpenStreetMap contributors.',
  'park.wildlifeTitle': 'Animals that live here',
  'park.wildlifePending': 'The species observed in this park, grouped by class and sorted by how often they are seen, are being prepared.',
  'park.photos': 'More photos',
  'park.facts': 'At a glance',
  'park.type': 'Type',
  'park.manager': 'Managed by',
  'park.area': 'Area',
  'park.counties': 'Counties',
  'park.accessLabel': 'Public access',
  'park.access.open': 'Open to the public',
  'park.access.restricted': 'Restricted (permit, season or partial access)',
  'park.access.closed': 'Closed to the public',
  'park.access.unknown': 'Not recorded',
  'park.hours': 'Hours',
  'park.official': 'Official website',
  'park.directions': 'Directions',
  'park.activities': 'Activities',
  'park.activitiesSource': 'Source: National Park Service.',
  'park.season': 'Weather and seasons',
  'park.sources': 'Sources',
  'park.generated': 'Data snapshot from {date}.',

  'attribution.wikipedia': 'From the Wikipedia article',
  'attribution.source': 'Source:',
  'common.back': 'Back to the atlas',

  'sources.title': 'Sources and attribution',
  'sources.lead':
    'The atlas is built from free, open sources. Data is collected by scripts into a static snapshot; the site does not call these services while you browse. Every photo and every quoted text shows its author, licence and source.',
  'sources.status.active': 'In use',
  'sources.status.planned': 'Planned',
  'sources.photoRule':
    'Photos are used only under CC0, CC BY or CC BY-SA licences, always with the author and licence shown.',

  'notFound.title': 'This page is off the map.',
  'notFound.text': 'The address may be mistyped, or the page has not been added yet.',

  'footer.tagline': 'A personal, non-commercial field atlas built with open biodiversity data.',
  'footer.independent':
    'Independent project. Not affiliated with the National Park Service or any agency.',
}

const dictionaries = { en }
let locale = 'en'

export function setLocale(next) {
  if (dictionaries[next]) locale = next
}

export function t(key, vars = {}) {
  const text = dictionaries[locale][key] ?? dictionaries.en[key] ?? key
  return text.replace(/\{(\w+)\}/g, (match, name) => (name in vars ? String(vars[name]) : match))
}
