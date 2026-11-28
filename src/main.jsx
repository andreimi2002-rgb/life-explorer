import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import Home from './pages/Home.jsx'
import StatePage from './pages/StatePage.jsx'
import { ParkPage, ParksPage, SourcesPage, SpeciesListPage, SpeciesPage } from './pages/OtherPages.jsx'
import NotFound from './pages/NotFound.jsx'
import './styles.css'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="states/:stateSlug" element={<StatePage />} />
          <Route path="states/:stateSlug/parks" element={<ParksPage />} />
          <Route path="parks/:parkSlug" element={<ParkPage />} />
          <Route path="species" element={<SpeciesListPage />} />
          <Route path="species/:speciesSlug" element={<SpeciesPage />} />
          <Route path="sources" element={<SourcesPage />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

createRoot(document.getElementById('root')).render(<App />)
