import React from 'react'

// Azure / service logos. Official Azure icon paths are ported from the
// architecture-diagram skill's icon set; a few (Event Hubs, database,
// analytics, clinical source) are clean Azure-styled glyphs for services
// that set doesn't cover. Each is a self-contained <svg> sized by ServiceIcon.

const ICONS = {
  source: (
    <svg viewBox="0 0 18 18" width="100%" height="100%">
      <rect x="3" y="1.5" width="12" height="15" rx="1.6" fill="#0078d4" />
      <path d="M9 5.4 v5 M6.5 7.9 h5" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" />
      <rect x="5" y="12.6" width="8" height="1.2" rx="0.6" fill="#83b9f9" />
    </svg>
  ),
  eventhub: (
    <svg viewBox="0 0 18 18" width="100%" height="100%">
      <rect x="1" y="2.6" width="16" height="12.8" rx="2" fill="#0078d4" />
      <path d="M4 6.2 h7 M4 9 h10 M4 11.8 h6" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" />
      <circle cx="14.4" cy="6.2" r="1.05" fill="#50e6ff" />
    </svg>
  ),
  openai: (
    <svg viewBox="0 0 18 18" width="100%" height="100%">
      <defs>
        <radialGradient id="azi-openai" cx="-67.981" cy="793.199" r=".45" gradientTransform="translate(-17939.03 20368.029) rotate(45) scale(25.091 -34.149)" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#83b9f9" /><stop offset="1" stopColor="#0078d4" /></radialGradient>
      </defs>
      <path d="m0,2.7v12.6c0,1.491,1.209,2.7,2.7,2.7h12.6c1.491,0,2.7-1.209,2.7-2.7V2.7c0-1.491-1.209-2.7-2.7-2.7H2.7C1.209,0,0,1.209,0,2.7ZM10.8,0v3.6c0,3.976,3.224,7.2,7.2,7.2h-3.6c-3.976,0-7.199,3.222-7.2,7.198v-3.598c0-3.976-3.224-7.2-7.2-7.2h3.6c3.976,0,7.2-3.224,7.2-7.2Z" fill="url(#azi-openai)" />
    </svg>
  ),
  database: (
    <svg viewBox="0 0 18 18" width="100%" height="100%">
      <defs>
        <linearGradient id="azi-db" x1="9" y1="2" x2="9" y2="16" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#5ea0ef" /><stop offset="1" stopColor="#0078d4" /></linearGradient>
      </defs>
      <path d="M3 4.2 V13.8 c0 1.22 2.69 2.2 6 2.2 s6 -.98 6 -2.2 V4.2" fill="url(#azi-db)" />
      <ellipse cx="9" cy="4.2" rx="6" ry="2.2" fill="#c3e1fb" />
      <path d="M3 8 c0 1.2 2.7 2.2 6 2.2 s6 -1 6 -2.2" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="1" />
      <path d="M3 11.4 c0 1.2 2.7 2.2 6 2.2 s6 -1 6 -2.2" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="1" />
    </svg>
  ),
  analytics: (
    <svg viewBox="0 0 18 18" width="100%" height="100%">
      <rect x="2" y="9" width="3.2" height="6.5" rx="0.6" fill="#0078d4" />
      <rect x="7.4" y="5.5" width="3.2" height="10" rx="0.6" fill="#50a0ef" />
      <rect x="12.8" y="2.5" width="3.2" height="13" rx="0.6" fill="#83b9f9" />
    </svg>
  ),
  blob: (
    <svg viewBox="0 0 18 18" width="100%" height="100%">
      <defs>
        <linearGradient id="azi-blob" x1="9" y1="15.83" x2="9" y2="5.79" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#b3b3b3" /><stop offset="0.26" stopColor="#c1c1c1" /><stop offset="1" stopColor="#e6e6e6" /></linearGradient>
      </defs>
      <path d="M.5,5.79h17v9.48a.57.57,0,0,1-.57.57H1.07a.57.57,0,0,1-.57-.57Z" fill="url(#azi-blob)" />
      <path d="M1.07,2.17H16.93a.57.57,0,0,1,.57.57V5.79H.5V2.73A.57.57,0,0,1,1.07,2.17Z" fill="#37c2b1" />
      <path d="M2.81,6.89H15.18a.27.27,0,0,1,.26.27v1.4a.27.27,0,0,1-.26.27H2.81a.27.27,0,0,1-.26-.27V7.16A.27.27,0,0,1,2.81,6.89Z" fill="#fff" />
      <path d="M2.82,9.68H15.19a.27.27,0,0,1,.26.27v1.41a.27.27,0,0,1-.26.27H2.82a.27.27,0,0,1-.26-.27V10A.27.27,0,0,1,2.82,9.68Z" fill="#37c2b1" />
      <path d="M2.82,12.5H15.19a.27.27,0,0,1,.26.27v1.41a.27.27,0,0,1-.26.27H2.82a.27.27,0,0,1-.26-.27V12.77A.27.27,0,0,1,2.82,12.5Z" fill="#258277" />
    </svg>
  ),
  appservice: (
    <svg viewBox="0 0 18 18" width="100%" height="100%">
      <defs>
        <radialGradient id="azi-as" cx="13428.81" cy="3518.86" r="56.67" gradientTransform="translate(-2005.33 -518.83) scale(0.15)" gradientUnits="userSpaceOnUse"><stop offset="0.18" stopColor="#5ea0ef" /><stop offset="1" stopColor="#0078d4" /></radialGradient>
      </defs>
      <path d="M14.21,15.72A8.5,8.5,0,0,1,3.79,2.28l.09-.06a8.5,8.5,0,0,1,10.33,13.5" fill="url(#azi-as)" />
      <path d="M6.69,7.23A13,13,0,0,1,15.6,3.65a8.47,8.47,0,0,0-1.49-1.44,14.34,14.34,0,0,0-4.69,1.1A12.54,12.54,0,0,0,5.34,6.13,2.76,2.76,0,0,1,6.69,7.23Z" fill="#fff" opacity="0.6" />
      <path d="M2.48,10.65a17.86,17.86,0,0,0-.83,2.62,7.82,7.82,0,0,0,.62.92c.18.23.35.44.55.65A17.94,17.94,0,0,1,3.9,11.37,2.76,2.76,0,0,1,2.48,10.65Z" fill="#fff" opacity="0.6" />
      <circle cx="4.38" cy="8.68" r="2.73" fill="#ddd" />
      <circle cx="10.13" cy="13.67" r="1.78" fill="#ccc" />
      <circle cx="14.18" cy="9.27" r="1.89" fill="#ddd" />
    </svg>
  ),
  apim: (
    <svg viewBox="0 0 18 18" width="100%" height="100%">
      <defs>
        <linearGradient id="azi-apim" x1="9" y1="16.82" x2="9" y2="1.18" gradientUnits="userSpaceOnUse"><stop offset="0" stopColor="#198ab3" /><stop offset="0.4" stopColor="#2dc6e9" /><stop offset="0.78" stopColor="#32d4f5" /></linearGradient>
      </defs>
      <path d="M14.18,5.89A4.85,4.85,0,0,0,9.23,1.18,5,5,0,0,0,4.48,4.47,4.61,4.61,0,0,0,.5,9,4.67,4.67,0,0,0,5.29,13.5a3,3,0,0,0,.42,0h1.2a1.47,1.47,0,0,1-.11-.56v0A1.51,1.51,0,0,1,7,12.21H5.6l-.31,0A3.41,3.41,0,0,1,1.77,9,3.33,3.33,0,0,1,4.68,5.73l.76-.12.25-.73A3.73,3.73,0,0,1,9.23,2.45,3.6,3.6,0,0,1,12.91,5.9V7L14,7.15a2.59,2.59,0,0,1,2.26,2.49,2.63,2.63,0,0,1-2.62,2.54h-1.23A3.92,3.92,0,0,0,8.54,9a.64.64,0,1,0,0,1.27,2.65,2.65,0,0,1,0,5.29.64.64,0,1,0,0,1.27,3.92,3.92,0,0,0,3.87-3.34h1.05a.64.64,0,0,0,.2,0A3.91,3.91,0,0,0,17.5,9.64,3.86,3.86,0,0,0,14.18,5.89Z" fill="url(#azi-apim)" />
      <rect x="6.8" y="11.35" width="3.12" height="3.12" rx="1.54" fill="#6f4bb2" />
    </svg>
  ),
  search: (
    <svg viewBox="0 0 18 18" width="100%" height="100%">
      <defs>
        <linearGradient id="azi-search" x1="9" y1="0.36" x2="9" y2="18.31" gradientUnits="userSpaceOnUse"><stop offset="0.18" stopColor="#5ea0ef" /><stop offset="1" stopColor="#0078d4" /></linearGradient>
      </defs>
      <path d="M18,11.32a4.12,4.12,0,0,0-3.51-4,5.15,5.15,0,0,0-5.25-5,5.25,5.25,0,0,0-5,3.49A4.86,4.86,0,0,0,0,10.59a5,5,0,0,0,5.07,4.82l.44,0h8.21a.78.78,0,0,0,.22,0A4.13,4.13,0,0,0,18,11.32Z" fill="url(#azi-search)" />
      <path d="M12.33,6.59a3.07,3.07,0,0,0-5.61.85,3.16,3.16,0,0,0,.33,2.27L4.71,12.08a.79.79,0,0,0,0,1.12.78.78,0,0,0,.56.23.76.76,0,0,0,.56-.23l2.33-2.36a3.14,3.14,0,0,0,.81.33,3.08,3.08,0,0,0,3.36-4.58Z" fill="#f2f2f2" />
      <ellipse cx="9.69" cy="8.18" rx="2.15" ry="2.16" fill="#83b9f9" />
    </svg>
  ),
  keyvault: (
    <svg viewBox="0 0 18 18" width="100%" height="100%">
      <defs>
        <radialGradient id="azi-kv" cx="38.95" cy="182.07" r="9.88" gradientTransform="translate(-28.71 -163.24) scale(0.94 0.94)" gradientUnits="userSpaceOnUse"><stop offset="0.27" stopColor="#ffd70f" /><stop offset="1" stopColor="#fea11b" /></radialGradient>
      </defs>
      <circle cx="9" cy="9" r="8.5" fill="#0078d4" />
      <circle cx="9" cy="9" r="7.34" fill="#fff" />
      <path d="M13.44,7.33a1.84,1.84,0,0,0,0-2.59L10.29,1.58a1.83,1.83,0,0,0-2.58,0L4.56,4.74a1.84,1.84,0,0,0,0,2.59L7.18,10a.51.51,0,0,1,.15.36v4.88a.63.63,0,0,0,.18.44l1.2,1.2a.41.41,0,0,0,.58,0l1.84-1.84a.25.25,0,0,0,0-.34l-.49-.49a.27.27,0,0,1,0-.37l.49-.49a.25.25,0,0,0,0-.34l-.49-.49a.27.27,0,0,1,0-.37l.49-.49a.25.25,0,0,0,0-.34l-.68-.69v-.25ZM9,2.35A1,1,0,1,1,9,4.42,1,1,0,1,1,9,2.35Z" fill="url(#azi-kv)" />
    </svg>
  ),
  monitor: (
    <svg viewBox="0 0 32 32" width="100%" height="100%">
      <circle cx="16" cy="16" r="14" fill="#0078d4" />
      <polyline points="6,20 11,14 16,17 21,9 26,12" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  workflow: (
    <svg viewBox="0 0 32 32" width="100%" height="100%">
      <circle cx="16" cy="16" r="13" fill="none" stroke="#0078d4" strokeWidth="2.5" />
      <path d="M16 6 A10 10 0 0 1 26 16" fill="none" stroke="#0078d4" strokeWidth="2.5" strokeLinecap="round" />
      <polygon points="26,12 26,20 22,16" fill="#0078d4" />
      <circle cx="16" cy="16" r="4" fill="#0078d4" />
    </svg>
  ),
  deltatable: (
    <svg viewBox="0 0 32 32" width="100%" height="100%">
      <path d="M6 4 L26 4 L16 28 Z" fill="#0078d4" />
      <path d="M10 12 L22 12 M12 18 L20 18" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
    </svg>
  ),
  databricks: (
    <svg viewBox="0 0 18 18" width="100%" height="100%">
      <path d="M1.155,4.93v.512L9,9.868l7.006-3.957,0,1.6L9,11.491,1.55,7.258l-.395.22V10.54L9,14.955l7.006-3.942,0,1.586L9,16.581,1.55,12.347l-.395.22v.519L9,17.5l7.845-4.414V10.021l-.4-.218L9,14.036,1.992,10.054V8.476L9,12.414,16.845,8V4.978l-.4-.219L9,8.993,2.352,5.215,9,1.46l5.476,3.094.479-.269V3.863L9,.5Z" fill="#ff3621" />
    </svg>
  )
}

export const ICON_LIST = [
  { id: '', name: 'None' },
  { id: 'source', name: 'Clinical source' },
  { id: 'eventhub', name: 'Event Hubs' },
  { id: 'openai', name: 'Azure OpenAI' },
  { id: 'database', name: 'Cosmos DB / SQL' },
  { id: 'analytics', name: 'Synapse / analytics' },
  { id: 'deltatable', name: 'Delta table' },
  { id: 'blob', name: 'Blob / ADLS' },
  { id: 'appservice', name: 'App Service' },
  { id: 'apim', name: 'API Management' },
  { id: 'search', name: 'AI Search' },
  { id: 'keyvault', name: 'Key Vault' },
  { id: 'monitor', name: 'Azure Monitor' },
  { id: 'workflow', name: 'Workflow / job' },
  { id: 'databricks', name: 'Databricks' }
]

export function ServiceIcon ({ id, size = 18 }) {
  const svg = ICONS[id]
  if (!svg) return null
  return (
    <span className="svc-ico" style={{ width: size, height: size, display: 'inline-flex', flex: '0 0 auto' }}>
      {svg}
    </span>
  )
}
