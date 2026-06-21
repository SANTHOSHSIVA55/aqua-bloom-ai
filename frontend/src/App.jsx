import React, { useState } from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import LandingPage from './pages/LandingPage'
import Dashboard from './pages/Dashboard'
import Prediction from './pages/Prediction'
import Simulation from './pages/Simulation'
import Forecast from './pages/Forecast'
import Analytics from './pages/Analytics'
import AlertsPage from './pages/AlertsPage'
import RiskMap from './pages/RiskMap'
import Navbar from './components/dashboard/Navbar'

export default function App() {
  const [darkMode, setDarkMode] = useState(true)

  return (
    <div className={darkMode ? 'dark' : ''}>
      <Router>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/*" element={
            <div className="min-h-screen bg-slate-950">
              <Navbar darkMode={darkMode} setDarkMode={setDarkMode} />
              <div className="pt-16">
                <Routes>
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/prediction" element={<Prediction />} />
                  <Route path="/simulation" element={<Simulation />} />
                  <Route path="/forecast" element={<Forecast />} />
                  <Route path="/analytics" element={<Analytics />} />
                  <Route path="/alerts" element={<AlertsPage />} />
                  <Route path="/map" element={<RiskMap />} />
                </Routes>
              </div>
            </div>
          } />
        </Routes>
      </Router>
    </div>
  )
}
