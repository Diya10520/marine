const express = require('express');
const cors    = require('cors');
const path    = require('path');

const app = express();
app.use(cors());
app.use(express.json());

// Serve the public folder (index.html, style.css, script.js)
app.use(express.static(path.join(__dirname, 'public')));

// --- API: Live species count (simulates a DB call) ---
app.get('/api/species', (req, res) => {
  const count = 118 + Math.floor(Math.random() * 12);
  res.json({ count, status: 'stable', lastUpdated: new Date().toISOString() });
});

// --- API: Zone health scores ---
app.get('/api/zones', (req, res) => {
  res.json([
    { zone: 'Pacific Ocean',       health: 62, pollution: 58, risk: 'Moderate' },
    { zone: 'Indian Ocean',        health: 48, pollution: 74, risk: 'High' },
    { zone: 'Atlantic Ocean',      health: 71, pollution: 42, risk: 'Low' },
    { zone: 'Great Barrier Reef',  health: 39, pollution: 81, risk: 'Critical' },
    { zone: 'Bay of Bengal',       health: 44, pollution: 77, risk: 'High' },
    { zone: 'Mediterranean Sea',   health: 55, pollution: 63, risk: 'Moderate' },
  ]);
});

// --- API: Submit report (stores in memory for demo) ---
const reports = [];
app.post('/api/report', (req, res) => {
  const report = { ...req.body, id: `OG-${Date.now()}`, timestamp: new Date().toISOString() };
  reports.push(report);
  console.log('New report filed:', report.id);
  res.json({ success: true, reportId: report.id });
});

app.get('/api/reports', (req, res) => res.json(reports));

const PORT = 3000;
app.listen(PORT, () => {
  console.log('');
  console.log('  🌊 OceanGuard AI — Marine Terminal');
  console.log('  ─────────────────────────────────────');
  console.log(`  Server running at http://localhost:${PORT}`);
  console.log('  Open the URL above in your browser');
  console.log('');
});