const XLSX = require('xlsx');
const fs   = require('fs');
const path = require('path');

const resultsFile  = path.join(__dirname, '../reports/pd-ui-results.json');
const outputExcel  = path.join(__dirname, '../reports/pd-ui-test-results.xlsx');
const dashboardDir = path.join(__dirname, '../reports/dashboards');
const now          = new Date();
const pad          = n => String(n).padStart(2, '0');
const stamp        = `${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;
const dashboardFile = path.join(dashboardDir, `dashboard-pd-ui-${stamp}.html`);
const indexFile     = path.join(dashboardDir, 'index.html');

if (!fs.existsSync(resultsFile)) { console.error('No pd-ui-results.json found'); process.exit(1); }
if (!fs.existsSync(dashboardDir)) fs.mkdirSync(dashboardDir, { recursive: true });

const data = JSON.parse(fs.readFileSync(resultsFile, 'utf-8'));

// ── Flatten results ───────────────────────────────────────────────────────────
const rows = [];
let no = 1;
function flatten(suites) {
    for (const suite of suites) {
        if (suite.specs) {
            for (const spec of suite.specs) {
                const ok     = spec.ok;
                const status = spec.tests?.[0]?.status ?? 'unknown';
                // test.fail() marks expected failures as ok=true, status='expected'
                // Real pass = ok true AND status != 'expected'
                // Defect/fail = status === 'expected' (test.fail() triggered as expected)
                const uiResult = (status === 'expected') ? 'FAIL' : (ok ? 'PASS' : 'FAIL');
                const reason   = (status === 'expected') ? 'Field not on page layout' : (ok ? '-' : 'Unexpected failure');
                const title    = spec.title.replace(/^\[DEFECT\] Field not on layout: "/, '').replace(/"$/, '').replace(/^Navigate/, 'Navigate');
                rows.push({
                    'No.':        no++,
                    'Test Case':  spec.title.replace(/^\[DEFECT\] /, ''),
                    'Field':      title,
                    'UI Result':  uiResult,
                    'Reason':     reason,
                    'Duration(s)': ((spec.tests?.[0]?.results?.[0]?.duration ?? 0) / 1000).toFixed(1),
                });
            }
        }
        if (suite.suites) flatten(suite.suites);
    }
}
flatten(data.suites ?? []);

// ── Tab check finding ─────────────────────────────────────────────────────────
const TAB_CHECK = {
    'No.':       rows.length + 1,
    'Test Case': 'Personal Discussion tab exists on PL Loan Application Record Page',
    'Field':     'Tab: Personal Discussion',
    'UI Result': 'FAIL',
    'Reason':    'Tab not found on PL_Loan_Application_Record_Page_Unified. Existing tabs: Details, Applicants, Repayment Detail, Document Checklists, Approval, Audit History, Sendback History, Document Checklist History, Fleet Details',
    'Duration(s)': '0.0',
};
rows.push(TAB_CHECK);

const passed = rows.filter(r => r['UI Result'] === 'PASS').length;
const failed = rows.filter(r => r['UI Result'] === 'FAIL').length;
const total  = rows.length;
const pct    = total > 0 ? Math.round((passed / total) * 100) : 0;

// ── Excel Export ──────────────────────────────────────────────────────────────
const wb = XLSX.utils.book_new();
const ws = XLSX.utils.json_to_sheet(rows);
ws['!cols'] = [
    { wch: 5  },
    { wch: 62 },
    { wch: 50 },
    { wch: 12 },
    { wch: 30 },
    { wch: 12 },
];
// Color header row
const range = XLSX.utils.decode_range(ws['!ref']);
for (let c = range.s.c; c <= range.e.c; c++) {
    const cell = ws[XLSX.utils.encode_cell({ r: 0, c })];
    if (cell) cell.s = { font: { bold: true }, fill: { fgColor: { rgb: '0F172A' } }, font: { color: { rgb: 'FFFFFF' }, bold: true } };
}
XLSX.utils.book_append_sheet(wb, ws, 'PD UI Test Results');

// Summary sheet
const summaryData = [
    { Metric: 'Total Tests',  Value: total  },
    { Metric: 'Passed',       Value: passed },
    { Metric: 'Failed',       Value: failed },
    { Metric: 'Pass Rate',    Value: `${pct}%` },
    { Metric: 'Run Date',     Value: now.toLocaleString() },
    { Metric: 'Object',       Value: 'Personal_Discussion__c' },
    { Metric: 'Sandbox',      Value: 'mmfsl--fesqa' },
];
const wsSummary = XLSX.utils.json_to_sheet(summaryData);
wsSummary['!cols'] = [{ wch: 16 }, { wch: 30 }];
XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary');

XLSX.writeFile(wb, outputExcel);
console.log(`Excel saved → ${outputExcel}`);

// ── Dashboard HTML ────────────────────────────────────────────────────────────
const gaugeOffset = 251 - (251 * pct / 100);
const gaugeColor  = pct === 100 ? '#22c55e' : pct >= 50 ? '#f59e0b' : '#ef4444';

const tableRows = rows.map(r => {
    const isPass   = r['UI Result'] === 'PASS';
    const badge    = isPass
        ? `<span style="background:#22c55e;color:#fff;padding:2px 10px;border-radius:20px;font-size:12px;font-weight:600;">✓ PASS</span>`
        : `<span style="background:#ef4444;color:#fff;padding:2px 10px;border-radius:20px;font-size:12px;font-weight:600;">✗ FAIL</span>`;
    return `<tr>
        <td style="padding:11px 16px;border-bottom:1px solid #f1f5f9;color:#64748b;text-align:center;">${r['No.']}</td>
        <td style="padding:11px 16px;border-bottom:1px solid #f1f5f9;color:#334155;">${r['Test Case']}</td>
        <td style="padding:11px 16px;border-bottom:1px solid #f1f5f9;text-align:center;">${badge}</td>
        <td style="padding:11px 16px;border-bottom:1px solid #f1f5f9;color:#64748b;text-align:center;">${r['Duration(s)']}s</td>
        <td style="padding:11px 16px;border-bottom:1px solid #f1f5f9;color:#ef4444;font-size:12px;">${isPass ? '' : r['Reason']}</td>
    </tr>`;
}).join('');

const dashHtml = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8"/>
    <meta name="viewport" content="width=device-width,initial-scale=1"/>
    <title>Personal Discussion UI — ${stamp}</title>
    <style>
        * { box-sizing:border-box; margin:0; padding:0; }
        body { font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif; background:#f1f5f9; color:#1e293b; }
        .header { background:linear-gradient(135deg,#0f172a 0%,#1e3a5f 100%); color:#fff; padding:28px 40px; display:flex; justify-content:space-between; align-items:center; }
        .header h1 { font-size:22px; font-weight:700; }
        .header p  { font-size:13px; opacity:0.6; margin-top:3px; }
        .header a  { color:#93c5fd; font-size:13px; text-decoration:none; border:1px solid rgba(147,197,253,0.4); padding:6px 14px; border-radius:6px; }
        .content { max-width:1100px; margin:32px auto; padding:0 24px; }
        .cards { display:grid; grid-template-columns:repeat(4,1fr); gap:16px; margin-bottom:28px; }
        .card { background:#fff; border-radius:12px; padding:20px 24px; box-shadow:0 1px 4px rgba(0,0,0,0.08); }
        .card .lbl { font-size:11px; color:#94a3b8; font-weight:600; text-transform:uppercase; letter-spacing:.5px; }
        .card .val { font-size:36px; font-weight:700; margin-top:6px; }
        .gauge { background:#fff; border-radius:12px; padding:16px 24px; box-shadow:0 1px 4px rgba(0,0,0,0.08); display:flex; flex-direction:column; align-items:center; justify-content:center; }
        .gauge .lbl { font-size:11px; color:#94a3b8; font-weight:600; text-transform:uppercase; letter-spacing:.5px; margin-bottom:6px; }
        .table-wrap { background:#fff; border-radius:12px; box-shadow:0 1px 4px rgba(0,0,0,0.08); overflow:hidden; }
        .table-title { padding:16px 20px; border-left:4px solid #3b82f6; font-weight:600; font-size:15px; color:#1e293b; display:flex; justify-content:space-between; align-items:center; }
        .table-title span { font-size:13px; color:#64748b; font-weight:400; }
        table { width:100%; border-collapse:collapse; }
        thead tr { background:#f8fafc; }
        th { padding:10px 16px; font-size:11px; color:#94a3b8; font-weight:600; text-transform:uppercase; letter-spacing:.5px; }
        th:first-child,th:nth-child(3),th:nth-child(4) { text-align:center; }
        th:nth-child(2),th:last-child { text-align:left; }
        .notice { margin-top:20px; background:#fef9c3; border:1px solid #fde047; border-radius:10px; padding:14px 20px; font-size:13px; color:#713f12; }
    </style>
</head>
<body>
<div class="header">
    <div>
        <h1>Personal Discussion — Field UI Visibility</h1>
        <p>Object: Personal_Discussion__c &nbsp;·&nbsp; Sandbox: mmfsl--fesqa &nbsp;·&nbsp; Run: ${now.toLocaleString()}</p>
    </div>
    <a href="index.html">← All Runs</a>
</div>
<div class="content">
    <div class="cards">
        <div class="card"><div class="lbl">Total Tests</div><div class="val" style="color:#1e293b;">${total}</div></div>
        <div class="card"><div class="lbl">Passed</div><div class="val" style="color:#22c55e;">${passed}</div></div>
        <div class="card"><div class="lbl">Failed</div><div class="val" style="color:#ef4444;">${failed}</div></div>
        <div class="gauge">
            <div class="lbl">Pass Rate</div>
            <svg width="90" height="90" viewBox="0 0 90 90">
                <circle cx="45" cy="45" r="40" fill="none" stroke="#f1f5f9" stroke-width="10"/>
                <circle cx="45" cy="45" r="40" fill="none" stroke="${gaugeColor}" stroke-width="10"
                    stroke-dasharray="251" stroke-dashoffset="${gaugeOffset}"
                    stroke-linecap="round" transform="rotate(-90 45 45)"/>
                <text x="45" y="50" text-anchor="middle" font-size="16" font-weight="700" fill="${gaugeColor}">${pct}%</text>
            </svg>
        </div>
    </div>
    <div class="table-wrap">
        <div class="table-title">Test Case Results <span>${passed} passed &nbsp;|&nbsp; ${failed} failed &nbsp;|&nbsp; ${total} total</span></div>
        <table>
            <thead><tr>
                <th style="width:50px;">#</th>
                <th>Test Case</th>
                <th style="width:110px;">UI Result</th>
                <th style="width:90px;">Duration</th>
                <th>Reason</th>
            </tr></thead>
            <tbody>${tableRows}</tbody>
        </table>
    </div>
    <div class="notice">
        ⚠️ <strong>${failed} fields are not present on the page layout.</strong>
        Fields exist on the <code>Personal_Discussion__c</code> object but have not been added to the <em>Personal Discussion Layout</em> in Salesforce Setup.
        Once added, re-running this test suite will reflect the updated results.
    </div>
</div>
</body>
</html>`;

fs.writeFileSync(dashboardFile, dashHtml, 'utf-8');
console.log(`Dashboard saved → ${dashboardFile}`);

// ── Rebuild index ─────────────────────────────────────────────────────────────
const allFiles = fs.readdirSync(dashboardDir)
    .filter(f => f.endsWith('.html') && f !== 'index.html')
    .sort().reverse();

function parseLabel(fname) {
    if (fname.includes('pd-ui')) return `Personal Discussion UI — ${fname.replace('dashboard-pd-ui-','').replace('.html','').replace(/_/g,':').replace(/-/g,'-')}`;
    const m = fname.match(/dashboard-(\d{4}-\d{2}-\d{2})_(\d{2})-(\d{2})-(\d{2})\.html/);
    return m ? `${m[1]}  ${m[2]}:${m[3]}:${m[4]}` : fname;
}

const indexRows = allFiles.map((f, i) => {
    const isLatest = i === 0;
    const isPD     = f.includes('pd-ui');
    const tag      = isPD ? '🔵 PD UI' : '🟢 Asset/API';
    return `<tr style="${isLatest ? 'background:#f0fdf4;' : ''}">
        <td style="padding:13px 20px;font-size:13px;color:#475569;">${parseLabel(f)}</td>
        <td style="padding:13px 20px;font-size:12px;">${tag}</td>
        <td style="padding:13px 20px;">
            <a href="${f}" style="color:#2563eb;font-weight:600;text-decoration:none;font-size:13px;">
                ${isLatest ? '▶ Open — ' : ''}${f}
            </a>
        </td>
    </tr>`;
}).join('');

const indexHtml = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8"/>
    <title>Salesforce QA — All Test Runs</title>
    <style>
        * { box-sizing:border-box; margin:0; padding:0; }
        body { font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif; background:#f1f5f9; color:#1e293b; }
        .header { background:linear-gradient(135deg,#0f172a 0%,#1e3a5f 100%); color:#fff; padding:28px 40px; }
        .header h1 { font-size:22px; font-weight:700; }
        .header p  { font-size:13px; opacity:0.6; margin-top:4px; }
        .content { max-width:960px; margin:32px auto; padding:0 24px; }
        table { width:100%; border-collapse:collapse; background:#fff; border-radius:12px; overflow:hidden; box-shadow:0 1px 4px rgba(0,0,0,0.08); }
        thead tr { background:#f8fafc; }
        th { padding:12px 20px; text-align:left; font-size:11px; color:#94a3b8; font-weight:600; text-transform:uppercase; letter-spacing:.5px; }
        tr { border-bottom:1px solid #f1f5f9; }
        tr:last-child { border-bottom:none; }
    </style>
</head>
<body>
<div class="header">
    <h1>Salesforce QA — All Test Runs</h1>
    <p>Sandbox: mmfsl--fesqa &nbsp;·&nbsp; ${allFiles.length} run(s) recorded</p>
</div>
<div class="content">
    <table>
        <thead><tr><th>Run</th><th>Type</th><th>Dashboard</th></tr></thead>
        <tbody>${indexRows}</tbody>
    </table>
</div>
</body>
</html>`;

fs.writeFileSync(indexFile, indexHtml, 'utf-8');
console.log(`Index updated → ${indexFile}`);
console.log(`Total: ${total} | Passed: ${passed} | Failed: ${failed} | Pass Rate: ${pct}%`);
