import React from 'react'
import { Link, useParams } from 'react-router-dom'
import { ExternalIcon, usePageTitle } from '../components/Layout.jsx'
import { StatusBadges } from '../components/SpeciesCard.jsx'
import { useData, useStates } from '../data.js'
import { t } from '../i18n.js'
import { GROUP_ICONS, IUCN_LABELS } from '../species.js'
import NotFound from './NotFound.jsx'
import PhotoFrame from '../components/PhotoFrame.jsx'
import { ReadMore, Skeleton } from '../components/Bits.jsx'
import SpeciesWhere from '../components/SpeciesWhere.jsx'
import { StateLabels, UsMiniMap } from '../components/StateLabels.jsx'

function PhotoFigure({ photo, alt, className = '' }) {
  return (
    <figure className={className}>
      <PhotoFrame src={photo.url} alt={alt} ratio={className.includes('park-hero-photo') ? 3 / 2 : 4 / 3} className="hero-frame" eager={className.includes('park-hero-photo')} />
      <figcaption>
        <span>
          <a href={photo.observationUrl || photo.pageUrl} target="_blank" rel="noreferrer">{photo.attribution}</a>
          {' · '}
          <a href={photo.licenseUrl} target="_blank" rel="noreferrer">{photo.license}</a>
          {' · '}{photo.source}
        </span>
      </figcaption>
    </figure>
  )
}

function TaxonRow({ label, value }) {
  if (!value) return null
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value.common ? <>{value.common} <span className="scientific">{value.name}</span></> : <span className="scientific">{value.name}</span>}</dd>
    </div>
  )
}

const ORIGIN_TEXT = {
  native: 'species.native',
  endemic: 'species.endemic',
  introduced: 'species.introduced',
  unknown: 'species.originUnknown',
}

export default function SpeciesPage() {
  const { speciesSlug } = useParams()
  const { status, data: item, error } = useData(`species/${speciesSlug}.json`)
  const { states } = useStates()
  usePageTitle(item?.name)

  if (status === 'loading') return <div className="section-inner section"><Skeleton count={4} /></div>
  if (status === 'error') return /\(404\)/.test(error) ? <NotFound /> : <div className="section-inner section"><p className="error-text" role="alert">{error}</p></div>

  const stateCodes = Object.keys(item.states)
  const state = states.find((entry) => entry.code === stateCodes[0])
  const [photo, ...morePhotos] = item.photos
  const c = item.conservation
  return (
    <article className="species-page">
      <section className="park-hero has-photo">
        <div className="park-hero-inner">
          <div className="park-hero-text">
            {state && (
              <Link className="breadcrumb" to={`/states/${state.slug}/species?group=${item.group}`}>
                ← {t(`group.${item.group}`)} · {state.name}
              </Link>
            )}
            <span className="type-badge group-badge">{GROUP_ICONS[item.group]} {t(`group.${item.group}`)}</span>
            <h1>{item.name}</h1>
            <p className="species-latin">{item.scientificName}</p>
            <StatusBadges item={item} full />
            <StateLabels item={item} states={states} />
            {item.danger && <p className="danger-note">⚠ {item.danger}</p>}
          </div>
          <PhotoFigure photo={photo} alt={item.name} className="park-hero-photo" />
        </div>
      </section>

      <div className="section-inner park-layout">
        <div className="park-main">
          <section className="panel">
            <h2>{t('park.about')}</h2>
            <ReadMore text={item.description.text} />
            <p className="attribution">
              {t('attribution.wikipedia')}{' '}
              <a href={item.description.url} target="_blank" rel="noreferrer">“{item.description.title}”</a>
              {' · '}
              <a href={item.description.licenseUrl} target="_blank" rel="noreferrer">{item.description.license}</a>
            </p>
          </section>

          {item.sections?.length > 0 && (
            <section className="panel field-notes">
              <h2>{t('speciesPage.fieldNotes')}</h2>
              {item.sections.map((section) => (
                <details key={section.id} className="note-section" open={section.id === item.sections[0].id}>
                  <summary>{section.label}</summary>
                  <p>{section.text}</p>
                </details>
              ))}
              <p className="attribution">
                {t('speciesPage.sectionsSource')}{' '}
                <a href={item.description.url} target="_blank" rel="noreferrer">“{item.description.title}”</a>
                {' · '}
                <a href={item.description.licenseUrl} target="_blank" rel="noreferrer">{item.description.license}</a>
              </p>
            </section>
          )}

          <section className="panel">
            <h2>{t('speciesPage.whereTitle')}</h2>
            <SpeciesWhere item={item} states={states} />
          </section>

          {morePhotos.length > 0 && (
            <section className="panel">
              <h2>{t('park.photos')}</h2>
              <div className="photo-strip">
                {morePhotos.map((entry) => <PhotoFigure key={entry.url} photo={entry} alt={item.name} />)}
              </div>
            </section>
          )}
        </div>

        <aside className="park-side">
          <section className="panel facts field-card">
            <h2>{t('speciesPage.fieldCard')}</h2>
            <dl>
              <TaxonRow label={t('taxon.class')} value={item.taxonomy.class} />
              <TaxonRow label={t('taxon.order')} value={item.taxonomy.order} />
              <TaxonRow label={t('taxon.family')} value={item.taxonomy.family} />
              <TaxonRow label={t('taxon.genus')} value={item.taxonomy.genus} />
              {stateCodes.map((code) => (
                <div key={code}>
                  <dt>{t('speciesPage.observations')}</dt>
                  <dd>{t('speciesPage.observationsValue', { n: item.states[code].observations.toLocaleString('en-US'), state: states.find((entry) => entry.code === code)?.name || code })}</dd>
                </div>
              ))}
              <div><dt>{t('speciesPage.origin')}</dt><dd>{t(ORIGIN_TEXT[item.establishment] || ORIGIN_TEXT.unknown)}</dd></div>
            </dl>
          </section>

          <section className="panel">
            <h2>{t('labels.foundIn')}</h2>
            <UsMiniMap present={Object.keys(item.states)} states={states} />
          </section>

          <section className="panel facts">
            <h2>{t('speciesPage.status')}</h2>
            <dl>
              <div>
                <dt>IUCN</dt>
                <dd>
                  {c.iucnLabel || t('speciesPage.notAssessed')}
                  {c.iucnOther && <span className="status-dispute">{t('speciesPage.iucnDispute', { other: IUCN_LABELS[c.iucnOther] || c.iucnOther })}</span>}
                </dd>
              </div>
              <div><dt>{t('speciesPage.esa')}</dt><dd>{c.esa || t('speciesPage.notListed')}</dd></div>
              {c.state && <div><dt>{t('speciesPage.stateList')}</dt><dd>{c.state.status} <span className="muted">({c.state.authority})</span></dd></div>}
            </dl>
            <p className="attribution">{t('speciesPage.statusSource')}</p>
          </section>

          <section className="panel">
            <h2>{t('park.sources')}</h2>
            <div className="link-list">
              <a href={item.links.inaturalist} target="_blank" rel="noreferrer">iNaturalist <ExternalIcon /></a>
              {item.links.wikipedia && <a href={item.links.wikipedia} target="_blank" rel="noreferrer">Wikipedia <ExternalIcon /></a>}
              {item.links.wikidata && <a href={item.links.wikidata} target="_blank" rel="noreferrer">Wikidata <ExternalIcon /></a>}
            </div>
            <p className="attribution">{t('park.generated', { date: item.generatedAt })}</p>
          </section>
        </aside>
      </div>
    </article>
  )
}
