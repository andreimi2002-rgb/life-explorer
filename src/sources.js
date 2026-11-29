// Data sources. "planned" = described in the plan, not yet in the published data.
// Change a status to "active" only when its data is in the snapshot.
export const SOURCES = [
  {
    name: 'PAD-US (USGS)',
    url: 'https://www.usgs.gov/programs/gap-analysis-project/science/pad-us-data-overview',
    use: 'Master list and boundaries of protected areas',
    licence: 'Public domain',
    status: 'active',
  },
  {
    name: 'National Park Service API',
    url: 'https://www.nps.gov/subjects/developer/index.htm',
    use: 'National park descriptions, activities and opening hours',
    licence: 'Public domain (photos per credit)',
    status: 'active',
  },
  {
    name: 'iNaturalist',
    url: 'https://www.inaturalist.org',
    use: 'Research-grade observations by state, classification, conservation status, origin and open-licence photos',
    licence: 'Observations CC0 / CC BY; photos per photo licence',
    status: 'active',
  },
  {
    name: 'GBIF',
    url: 'https://www.gbif.org',
    use: 'Taxonomy and extra occurrence records when a park has no iNaturalist place',
    licence: 'Per dataset (CC0 / CC BY)',
    status: 'planned',
  },
  {
    name: 'Wikidata',
    url: 'https://www.wikidata.org',
    use: 'Matching species to articles; IUCN status and structured facts',
    licence: 'CC0',
    status: 'active',
  },
  {
    name: 'Wikipedia',
    url: 'https://en.wikipedia.org',
    use: 'Species and park descriptions, quoted with attribution',
    licence: 'CC BY-SA 4.0',
    status: 'active',
  },
  {
    name: 'Wikimedia Commons',
    url: 'https://commons.wikimedia.org',
    use: 'Photos with verified author and licence',
    licence: 'Per file (CC0 / CC BY / CC BY-SA / public domain only)',
    status: 'active',
  },
  {
    name: 'USFWS ECOS',
    url: 'https://ecos.fws.gov',
    use: 'Federal Endangered Species Act listings',
    licence: 'Public domain',
    status: 'planned',
  },
  {
    name: 'U.S. Census Bureau',
    url: 'https://www.census.gov/geographies/mapping-files.html',
    use: 'State and county boundaries for maps',
    licence: 'Public domain',
    status: 'active',
  },
  {
    name: 'OpenStreetMap / OpenFreeMap',
    url: 'https://openfreemap.org',
    use: 'Background map tiles',
    licence: 'ODbL, © OpenStreetMap contributors',
    status: 'active',
  },
]
