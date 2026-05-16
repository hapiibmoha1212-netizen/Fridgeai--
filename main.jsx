import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'

// Hide splash once React mounts
window.__hideSplash?.()

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
