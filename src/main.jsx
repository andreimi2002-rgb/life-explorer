import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import Home from './pages/Home.jsx'
import StatePage from './pages/StatePage.jsx'
import { SourcesPage } from './pages/OtherPages.jsx'
import SpeciesListPage from './pages/SpeciesListPage.jsx'
import SpeciesPage from './pages/SpeciesPage.jsx'
import { ACTIVE_STATE } from './components/Layout.jsx'
import ParksPage from './pages/ParksPage.jsx'
import ParkPage from './pages/ParkPage.jsx'
import NotFound from './pages/NotFound.jsx'
import { StatesIndex } from './pages/Home.jsx'
import './styles.css'
import './components.css'
import './species.css'
import './links.css'
import './premium.css'
import './dark.css'
import { applyTheme } from './theme.js'

applyTheme()

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="states/:stateSlug" element={<StatePage />} />
          <Route path="states/:stateSlug/parks" element={<ParksPage />} />
          <Route path="parks/:parkSlug" element={<ParkPage />} />
          <Route path="states/:stateSlug/species" element={<SpeciesListPage />} />
          <Route path="species" element={<SpeciesListPage />} />
          <Route path="parks" element={<ParksPage />} />
          <Route path="states" element={<StatesIndex />} />
          <Route path="species/:speciesSlug" element={<SpeciesPage />} />
          <Route path="sources" element={<SourcesPage />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

createRoot(document.getElementById('root')).render(<App />)
