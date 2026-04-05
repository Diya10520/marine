/* ============================================
   OCEANGUARD AI — SCRIPT.JS
   ============================================ */

// ---- COUNTER ANIMATION ----
function animateCounter(id, target, suffix, duration) {
  const el = document.getElementById(id);
  if (!el) return;
  let val = 0;
  const step = target / (duration / 16);
  const t = setInterval(() => {
    val = Math.min(val + step, target);
    el.textContent = Math.floor(val) + suffix;
    if (val >= target) clearInterval(t);
  }, 16);
}

window.addEventListener('load', () => {
  setTimeout(() => animateCounter('stat1', 47,  '',  1800), 300);
  setTimeout(() => animateCounter('stat2', 124, '',  1800), 500);
  setTimeout(() => animateCounter('stat3', 94,  '%', 1800), 700);
});

// ---- LAUNCH ----
let map = null;
let mapLayers = { pollution: [], bio: [], fish: [] };

function launchDashboard() {
  document.getElementById('intro-screen').classList.add('exit');
  setTimeout(() => {
    document.getElementById('intro-screen').style.display = 'none';
    document.getElementById('dashboard').classList.remove('hidden');
    // Wait for element to be in DOM before initialising map
    setTimeout(initMap, 100);
    initCharts();
    startLiveMetrics();
  }, 800);
}

function exitDash() {
  if (confirm('Exit the Marine Terminal?')) location.reload();
}

function goReport() {
  window.location.href = 'report.html';
}

// ---- TABS ----
function switchTab(name, btn) {
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.add('hidden'));
  document.querySelectorAll('.nav-tab').forEach(b => b.classList.remove('active'));
  document.getElementById('tab-' + name).classList.remove('hidden');
  btn.classList.add('active');
  // Trigger map resize if switching to monitor
  if (name === 'monitor' && map) {
    setTimeout(() => map.invalidateSize(), 50);
  }
}

// ---- MAP ----
function initMap() {
  const mapEl = document.getElementById('map');
  if (!mapEl || map) return;

  // Force dimensions before Leaflet init
  mapEl.style.height = '100%';
  mapEl.style.minHeight = '300px';

  map = L.map('map', {
    zoomControl: true,
    scrollWheelZoom: true,
    attributionControl: false
  }).setView([15, 20], 2);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 18,
    attribution: '© OpenStreetMap'
  }).addTo(map);

  L.control.attribution({ prefix: '' }).addTo(map);

  // POLLUTION ZONES (red)
  const pollutionData = [
    { latlng: [19.1, 72.8],    r: 180000, label: '🛢 Oil Spill — Mumbai Coast',     sev: 'CRITICAL' },
    { latlng: [-18.5, 147.5],  r: 250000, label: '🧴 Plastic — Great Barrier Reef', sev: 'HIGH' },
    { latlng: [29.0, -89.5],   r: 200000, label: '☣ Chemical — Gulf of Mexico',     sev: 'CRITICAL' },
    { latlng: [23.0, 90.0],    r: 160000, label: '🛢 Oil — Bay of Bengal',           sev: 'HIGH' },
    { latlng: [36.0, 14.0],    r: 120000, label: '🧴 Plastic — Mediterranean Sea',  sev: 'MODERATE' },
  ];

  pollutionData.forEach(z => {
    const col = z.sev === 'CRITICAL' ? '#ff4b2b' : z.sev === 'HIGH' ? '#f5a623' : '#f5f523';
    const c = L.circle(z.latlng, {
      color: col, fillColor: col, fillOpacity: 0.18, weight: 1.5, radius: z.r
    }).addTo(map).bindPopup(`<b style="color:${col}">${z.sev}</b><br>${z.label}`);
    mapLayers.pollution.push(c);
  });

  // FISH / HEALTHY ZONES (green dots)
  const fishData = [
    { latlng: [10.0,  80.0],  label: '🐟 Fish Sanctuary — Bay of Bengal' },
    { latlng: [-10.0,-100.0], label: '🐟 Fish Zone — South Pacific' },
    { latlng: [45.0, -40.0],  label: '🐟 Healthy Zone — North Atlantic' },
    { latlng: [0.0,   60.0],  label: '🐟 Marine Reserve — Indian Ocean' },
    { latlng: [20.0,  65.0],  label: '🐟 Sanctuary — Arabian Sea' },
  ];

  fishData.forEach(z => {
    const m = L.circleMarker(z.latlng, {
      color: '#00ff88', fillColor: '#00ff88', fillOpacity: 0.55, radius: 9, weight: 2
    }).addTo(map).bindPopup(z.label);
    mapLayers.fish.push(m);
  });

  // BIODIVERSITY ZONES (cyan dashed)
  const bioData = [
    { latlng: [-5.0,  130.0], r: 350000, label: '🪸 Coral Triangle — High Biodiversity' },
    { latlng: [9.0,  -79.5],  r: 200000, label: '🐠 Caribbean — Diverse Ecosystem' },
    { latlng: [-25.0, 130.0], r: 280000, label: '🌿 Great Australian Bight' },
  ];

  bioData.forEach(z => {
    const c = L.circle(z.latlng, {
      color: '#00f2fe', fillColor: '#00f2fe', fillOpacity: 0.08,
      weight: 1, dashArray: '6 4', radius: z.r
    }).addTo(map).bindPopup(z.label);
    mapLayers.bio.push(c);
  });

  // Force a resize after everything is added
  setTimeout(() => map.invalidateSize(), 200);
}

// ---- MAP LAYER FILTER ----
function setMapLayer(layer, btn) {
  document.querySelectorAll('.ctrl-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');

  const toggle = (arr, show) => arr.forEach(l => {
    show ? (!map.hasLayer(l) && map.addLayer(l)) : (map.hasLayer(l) && map.removeLayer(l));
  });

  toggle(mapLayers.pollution, layer === 'all' || layer === 'pollution');
  toggle(mapLayers.bio,       layer === 'all' || layer === 'bio');
  toggle(mapLayers.fish,      layer === 'all' || layer === 'fish');
}

// ---- SEARCH ----
const LOCATIONS = {
  'mumbai':              [19.1,  72.8,  8],
  'pacific':             [0,   -160,   3],
  'indian ocean':        [-10,   80,   4],
  'atlantic':            [20,   -30,   3],
  'great barrier reef':  [-18.5,147.5, 6],
  'gulf of mexico':      [25,   -90,   5],
  'arctic':              [80,    0,    3],
  'mediterranean':       [36,    18,   5],
  'bay of bengal':       [15,    88,   5],
  'caribbean':           [18,   -75,   5],
  'arabian sea':         [15,    65,   5],
  'south pacific':       [-20, -140,   4],
  'coral triangle':      [-5,   130,   5],
};

async function findOcean() {
  const q = document.getElementById('loc-input').value.trim().toLowerCase();
  if (!q) return;

  const local = LOCATIONS[q];
  if (local) {
    map.flyTo([local[0], local[1]], local[2], { duration: 1.5 });
    L.marker([local[0], local[1]]).addTo(map).bindPopup(q.toUpperCase()).openPopup();
    return;
  }

  try {
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=1`;
    const r = await fetch(url);
    const d = await r.json();
    if (d.length > 0) {
      const pos = [parseFloat(d[0].lat), parseFloat(d[0].lon)];
      map.flyTo(pos, 7, { duration: 1.5 });
      L.marker(pos).addTo(map).bindPopup(d[0].display_name).openPopup();
    } else {
      alert("Not found. Try: Mumbai, Pacific, Great Barrier Reef, Mediterranean");
    }
  } catch {
    alert("Try typing: Mumbai, Pacific, Indian Ocean, Atlantic, Caribbean");
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const inp = document.getElementById('loc-input');
  if (inp) inp.addEventListener('keydown', e => { if (e.key === 'Enter') findOcean(); });
});

// ---- AI ANALYSIS ----
const AI_DATA = {
  Oil: {
    risk: 'CRITICAL', cls: 'risk-critical', color: '#ff4b2b',
    text: 'AI detects 89% probability of drift toward coral sectors within 12–18 hours. Ocean currents at 2.4 knots NE. Immediate containment booms required. Wildlife evacuation protocols activated.',
    actions: ['Deploy Containment Boom', 'Alert Coast Guard', 'Activate Drone Survey', 'Notify Marine Biology Team']
  },
  Plastic: {
    risk: 'HIGH', cls: 'risk-high', color: '#f5a623',
    text: 'Plastic gyre accumulation detected. AI models show 72% probability of debris reaching Fish Sanctuary B-4 within 7 days. Micro-plastic toxicity risk for local food chain is elevated.',
    actions: ['Deploy Cleanup Drones', 'Sample Water Quality', 'Tag for Satellite Tracking', 'Issue Fishing Advisory']
  },
  Chemical: {
    risk: 'CRITICAL', cls: 'risk-critical', color: '#ff4b2b',
    text: 'Toxicity levels 340% above safe threshold. AI recommends immediate water sampling within 5km radius. Species mortality risk within 48 hours: HIGH. Industrial discharge source logged.',
    actions: ['Emergency Water Sampling', 'Alert Environment Ministry', 'Restrict Fishing Zone', 'Deploy Neutralizing Agents']
  },
  Thermal: {
    risk: 'HIGH', cls: 'risk-high', color: '#f5a623',
    text: 'Sea surface temperature 2.8°C above seasonal baseline. Coral bleaching threshold exceeded in 3 reef sectors. AI predicts 55% coral coverage loss if anomaly persists 14+ days.',
    actions: ['Monitor Coral Bleaching', 'Track Species Migration', 'Alert Climate Research', 'Increase Buoy Frequency']
  },
  Noise: {
    risk: 'MODERATE', cls: 'risk-moderate', color: '#00ff88',
    text: 'Underwater noise at 178 dB — above safe cetacean threshold of 160 dB. Irregular whale migration patterns detected. 3 whale pods affected in current scan area.',
    actions: ['Reroute Shipping Lane', 'Notify Maritime Authority', 'Deploy Acoustic Buoys', 'Track Cetacean Movement']
  }
};

function runAI() {
  const type = document.getElementById('pollutant').value;
  const box  = document.getElementById('ai-result');
  if (!type) { box.classList.add('hidden'); return; }

  const d = AI_DATA[type];
  box.classList.remove('hidden');
  box.style.borderLeftColor = d.color;
  document.getElementById('risk-badge').textContent = d.risk;
  document.getElementById('risk-badge').className = 'risk-badge ' + d.cls;
  document.getElementById('ai-text').textContent = d.text;
  document.getElementById('ai-actions').innerHTML = d.actions.map(a => `<span class="action-tag">→ ${a}</span>`).join('');
}

// ---- LIVE METRICS ----
function startLiveMetrics() {
  setInterval(() => {
    const s = (id, base, rng, sfx) => {
      const el = document.getElementById(id);
      if (el) el.textContent = (base + Math.floor(Math.random() * rng)) + sfx;
    };
    s('m-species',  115, 14, '');
    s('m-pollution', 62, 12, '%');
    s('m-coral',     38, 10, '%');
    s('m-oxygen',    78,  8, '%');

    const h = 48 + Math.floor(Math.random() * 12);
    const f = document.getElementById('health-fill');
    const p = document.getElementById('health-pct');
    if (f) f.style.width = h + '%';
    if (p) p.textContent = h + '%';
  }, 4000);
}

// ---- CHARTS ----
function initCharts() {
  const ticks = { color:'#4a8aaa', font:{ family:'Rajdhani', size:11 } };
  const grid  = { color:'rgba(0,180,220,0.07)' };
  const legend = { labels:{ color:'#4a8aaa', font:{ family:'Rajdhani', size:12 }, boxWidth:12 } };
  const base  = { plugins:{ legend }, scales:{ x:{ grid, ticks }, y:{ grid, ticks } } };

  if (document.getElementById('pollutionChart')) {
    new Chart(document.getElementById('pollutionChart'), {
      type: 'line',
      data: {
        labels: ['Nov','Dec','Jan','Feb','Mar','Apr'],
        datasets: [
          { label:'Pollution Index', data:[58,63,61,70,67,72], borderColor:'#ff4b2b', backgroundColor:'rgba(255,75,43,0.1)', fill:true, tension:0.4, pointRadius:4, pointBackgroundColor:'#ff4b2b' },
          { label:'Plastic Level',   data:[40,44,42,48,45,51], borderColor:'#f5a623', backgroundColor:'rgba(245,166,35,0.08)', fill:true, tension:0.4, pointRadius:4, pointBackgroundColor:'#f5a623' }
        ]
      },
      options: { ...base, responsive:true, maintainAspectRatio:true }
    });
  }

  if (document.getElementById('fishChart')) {
    new Chart(document.getElementById('fishChart'), {
      type: 'bar',
      data: {
        labels: ['Nov','Dec','Jan','Feb','Mar','Apr'],
        datasets: [{
          label: 'Fish Population (thousands)',
          data: [1580,1520,1490,1430,1380,1350],
          backgroundColor:'rgba(0,242,254,0.25)', borderColor:'#00f2fe', borderWidth:1, borderRadius:4
        }]
      },
      options: { ...base, responsive:true, maintainAspectRatio:true }
    });
  }

  if (document.getElementById('bioChart')) {
    new Chart(document.getElementById('bioChart'), {
      type: 'radar',
      data: {
        labels: ['Coral Reefs','Deep Sea','Coastal','Open Ocean','Arctic','Mangroves'],
        datasets: [
          { label:'Current', data:[43,71,55,68,62,48], borderColor:'#00ff88', backgroundColor:'rgba(0,255,136,0.1)', pointBackgroundColor:'#00ff88' },
          { label:'5yr Avg', data:[61,78,70,75,69,64], borderColor:'#00f2fe', backgroundColor:'rgba(0,242,254,0.05)', pointBackgroundColor:'#00f2fe' }
        ]
      },
      options: {
        responsive:true, maintainAspectRatio:true,
        scales:{ r:{ grid:{ color:'rgba(0,180,220,0.1)' }, ticks:{ color:'#4a8aaa', backdropColor:'transparent', font:{size:9} }, pointLabels:{ color:'#4a8aaa', font:{family:'Rajdhani',size:11} } } },
        plugins: { legend }
      }
    });
  }
}