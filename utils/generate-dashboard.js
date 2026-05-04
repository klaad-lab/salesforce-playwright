const fs   = require('fs');
const path = require('path');

const resultsPath    = path.join(__dirname, '../reports/results.json');
const dashboardsDir  = path.join(__dirname, '../reports/dashboards');
const indexPath      = path.join(__dirname, '../reports/dashboards/index.html');

if (!fs.existsSync(resultsPath)) {
    console.error('No results.json found. Run tests first: npx playwright test');
    process.exit(1);
}

if (!fs.existsSync(dashboardsDir)) fs.mkdirSync(dashboardsDir, { recursive: true });

const data   = JSON.parse(fs.readFileSync(resultsPath, 'utf-8'));
const suites = data.suites ?? [];
const now    = new Date();
const runAt  = now.toLocaleString();

// Format: dashboard-2026-04-29_14-30-00.html
const pad    = n => String(n).padStart(2, '0');
const stamp  = `${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;
const fileName      = `dashboard-${stamp}.html`;
const dashboardPath = path.join(dashboardsDir, fileName);

// ── Flatten tests ────────────────────────────────────────────────────────────
function flattenTests(suites, suiteName = '') {
    const tests = [];
    for (const suite of suites) {
        const name = suiteName ? `${suiteName} › ${suite.title}` : suite.title;
        if (suite.specs) {
            for (const spec of suite.specs) {
                for (const test of spec.tests) {
                    const result   = test.results?.[0] ?? {};
                    const status   = result.status ?? 'unknown';
                    const duration = result.duration ?? 0;
                    const error    = result.error?.message?.replace(/\x1B\[[0-9;]*m/g, '') ?? '';
                    tests.push({ suite: name, title: spec.title, status, duration: (duration / 1000).toFixed(2), error });
                }
            }
        }
        if (suite.suites) tests.push(...flattenTests(suite.suites, name));
    }
    return tests;
}

const tests  = flattenTests(suites);
const passed = tests.filter(t => t.status === 'passed').length;
const failed = tests.filter(t => t.status === 'failed').length;
const total  = tests.length;
const pct    = total > 0 ? Math.round((passed / total) * 100) : 0;

const grouped = {};
for (const t of tests) {
    if (!grouped[t.suite]) grouped[t.suite] = [];
    grouped[t.suite].push(t);
}

// ── Helpers ──────────────────────────────────────────────────────────────────
function statusBadge(status) {
    const map = {
        passed:  { bg: '#22c55e', label: '✓ PASSED' },
        failed:  { bg: '#ef4444', label: '✗ FAILED' },
        skipped: { bg: '#f59e0b', label: '⊘ SKIPPED' },
    };
    const s = map[status] ?? { bg: '#6b7280', label: status.toUpperCase() };
    return `<span style="background:${s.bg};color:#fff;padding:2px 10px;border-radius:20px;font-size:12px;font-weight:600;">${s.label}</span>`;
}

function suiteRows(suiteName) {
    return grouped[suiteName].map(t => `
        <tr>
            <td style="padding:12px 16px;border-bottom:1px solid #f1f5f9;color:#334155;">${t.title}</td>
            <td style="padding:12px 16px;border-bottom:1px solid #f1f5f9;text-align:center;">${statusBadge(t.status)}</td>
            <td style="padding:12px 16px;border-bottom:1px solid #f1f5f9;text-align:center;color:#64748b;">${t.duration}s</td>
            <td style="padding:12px 16px;border-bottom:1px solid #f1f5f9;color:#ef4444;font-size:12px;font-family:monospace;">${t.error ? t.error.split('\n')[0] : ''}</td>
        </tr>`).join('');
}

function suiteBlocks() {
    return Object.keys(grouped).map(suiteName => {
        const s     = grouped[suiteName];
        const sp    = s.filter(t => t.status === 'passed').length;
        const sf    = s.filter(t => t.status === 'failed').length;
        const color = sf > 0 ? '#ef4444' : '#22c55e';
        return `
        <div style="background:#fff;border-radius:12px;box-shadow:0 1px 4px rgba(0,0,0,0.08);margin-bottom:24px;overflow:hidden;">
            <div style="padding:14px 20px;border-left:4px solid ${color};display:flex;justify-content:space-between;align-items:center;">
                <span style="font-weight:600;color:#1e293b;font-size:15px;">${suiteName}</span>
                <span style="font-size:13px;color:#64748b;">${sp} passed &nbsp;|&nbsp; ${sf} failed &nbsp;|&nbsp; ${s.length} total</span>
            </div>
            <table style="width:100%;border-collapse:collapse;">
                <thead>
                    <tr style="background:#f8fafc;">
                        <th style="padding:10px 16px;text-align:left;font-size:12px;color:#94a3b8;font-weight:600;text-transform:uppercase;letter-spacing:.5px;">Test</th>
                        <th style="padding:10px 16px;text-align:center;font-size:12px;color:#94a3b8;font-weight:600;text-transform:uppercase;letter-spacing:.5px;">Status</th>
                        <th style="padding:10px 16px;text-align:center;font-size:12px;color:#94a3b8;font-weight:600;text-transform:uppercase;letter-spacing:.5px;">Duration</th>
                        <th style="padding:10px 16px;text-align:left;font-size:12px;color:#94a3b8;font-weight:600;text-transform:uppercase;letter-spacing:.5px;">Error</th>
                    </tr>
                </thead>
                <tbody>${suiteRows(suiteName)}</tbody>
            </table>
        </div>`;
    }).join('');
}

const gaugeOffset = 251 - (251 * pct / 100);
const gaugeColor  = pct === 100 ? '#22c55e' : pct >= 70 ? '#f59e0b' : '#ef4444';

// ── Dashboard HTML ───────────────────────────────────────────────────────────
const dashboardHtml = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8"/>
    <meta name="viewport" content="width=device-width,initial-scale=1"/>
    <title>Salesforce Test Dashboard – ${stamp}</title>
    <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #f1f5f9; color: #1e293b; }
        .header { background: linear-gradient(135deg, #0f172a 0%, #1e3a5f 100%); color: #fff; padding: 28px 40px; display: flex; justify-content: space-between; align-items: center; }
        .header h1 { font-size: 22px; font-weight: 700; letter-spacing: -0.3px; }
        .header p  { font-size: 13px; opacity: 0.6; margin-top: 2px; }
        .header a  { color: #93c5fd; font-size: 13px; text-decoration: none; border: 1px solid rgba(147,197,253,0.4); padding: 6px 14px; border-radius: 6px; }
        .header a:hover { background: rgba(147,197,253,0.1); }
        .content { max-width: 1100px; margin: 32px auto; padding: 0 24px; }
        .cards { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 32px; }
        .card { background: #fff; border-radius: 12px; padding: 20px 24px; box-shadow: 0 1px 4px rgba(0,0,0,0.08); }
        .card .label { font-size: 12px; color: #94a3b8; font-weight: 600; text-transform: uppercase; letter-spacing: .5px; }
        .card .value { font-size: 36px; font-weight: 700; margin-top: 6px; }
        .gauge-wrap { background: #fff; border-radius: 12px; padding: 20px 24px; box-shadow: 0 1px 4px rgba(0,0,0,0.08); display: flex; flex-direction: column; align-items: center; justify-content: center; }
        .gauge-wrap .label { font-size: 12px; color: #94a3b8; font-weight: 600; text-transform: uppercase; letter-spacing: .5px; margin-bottom: 8px; }
    </style>
</head>
<body>
<div class="header">
    <div>
        <h1>Salesforce QA Test Dashboard</h1>
        <p>Sandbox: mmfsl--fesqa &nbsp;·&nbsp; Run: ${runAt}</p>
    </div>
    <a href="index.html">← All Runs</a>
</div>
<div class="content">
    <div class="cards">
        <div class="card">
            <div class="label">Total Tests</div>
            <div class="value" style="color:#1e293b;">${total}</div>
        </div>
        <div class="card">
            <div class="label">Passed</div>
            <div class="value" style="color:#22c55e;">${passed}</div>
        </div>
        <div class="card">
            <div class="label">Failed</div>
            <div class="value" style="color:#ef4444;">${failed}</div>
        </div>
        <div class="gauge-wrap">
            <div class="label">Pass Rate</div>
            <svg width="90" height="90" viewBox="0 0 90 90">
                <circle cx="45" cy="45" r="40" fill="none" stroke="#f1f5f9" stroke-width="10"/>
                <circle cx="45" cy="45" r="40" fill="none" stroke="${gaugeColor}" stroke-width="10"
                    stroke-dasharray="251" stroke-dashoffset="${gaugeOffset}"
                    stroke-linecap="round" transform="rotate(-90 45 45)"/>
                <text x="45" y="50" text-anchor="middle" font-size="16" font-weight="700" fill="${gaugeColor}">${pct}%</text>
            </svg>
        </div>
    </div>
    ${suiteBlocks()}
</div>
</body>
</html>`;

fs.writeFileSync(dashboardPath, dashboardHtml, 'utf-8');

// ── Rebuild index ────────────────────────────────────────────────────────────
const allFiles = fs.readdirSync(dashboardsDir)
    .filter(f => f.startsWith('dashboard-') && f.endsWith('.html'))
    .sort()
    .reverse();  // newest first

function parseStamp(fname) {
    // dashboard-2026-04-29_14-30-00.html → readable date
    const m = fname.match(/dashboard-(\d{4}-\d{2}-\d{2})_(\d{2})-(\d{2})-(\d{2})\.html/);
    if (!m) return fname;
    return `${m[1]}  ${m[2]}:${m[3]}:${m[4]}`;
}

const rows = allFiles.map((f, i) => {
    const isLatest = i === 0;
    return `
    <tr style="${isLatest ? 'background:#f0fdf4;' : ''}">
        <td style="padding:14px 20px;font-size:13px;color:#475569;">${parseStamp(f)}</td>
        <td style="padding:14px 20px;">
            <a href="${f}" style="color:#2563eb;font-weight:600;text-decoration:none;font-size:13px;">
                ${isLatest ? '🟢 Latest — ' : ''}${f}
            </a>
        </td>
    </tr>`;
}).join('');

const indexHtml = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8"/>
    <meta name="viewport" content="width=device-width,initial-scale=1"/>
    <title>Salesforce QA – All Test Runs</title>
    <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #f1f5f9; color: #1e293b; }
        .header { background: linear-gradient(135deg, #0f172a 0%, #1e3a5f 100%); color: #fff; padding: 28px 40px; }
        .header h1 { font-size: 22px; font-weight: 700; }
        .header p  { font-size: 13px; opacity: 0.6; margin-top: 4px; }
        .content { max-width: 900px; margin: 32px auto; padding: 0 24px; }
        table { width: 100%; border-collapse: collapse; background: #fff; border-radius: 12px; overflow: hidden; box-shadow: 0 1px 4px rgba(0,0,0,0.08); }
        thead tr { background: #f8fafc; }
        th { padding: 12px 20px; text-align: left; font-size: 12px; color: #94a3b8; font-weight: 600; text-transform: uppercase; letter-spacing: .5px; }
        tr { border-bottom: 1px solid #f1f5f9; }
        tr:last-child { border-bottom: none; }
    </style>
</head>
<body>
<div class="header">
    <h1>Salesforce QA – All Test Runs</h1>
    <p>Sandbox: mmfsl--fesqa &nbsp;·&nbsp; ${allFiles.length} run(s) recorded</p>
</div>
<div class="content">
    <table>
        <thead>
            <tr>
                <th>Run Date &amp; Time</th>
                <th>Dashboard File</th>
            </tr>
        </thead>
        <tbody>${rows}</tbody>
    </table>
</div>
</body>
</html>`;

fs.writeFileSync(indexPath, indexHtml, 'utf-8');

console.log(`Dashboard saved  → reports/dashboards/${fileName}`);
console.log(`Index updated    → reports/dashboards/index.html`);
console.log(`Total runs saved : ${allFiles.length}`);
