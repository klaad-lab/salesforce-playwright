const XLSX = require('xlsx');
const fs   = require('fs');
const path = require('path');

const resultsFile   = path.join(__dirname, '../reports/results.json');
const outputExcel   = path.join(__dirname, '../reports/deviation-master-results.xlsx');
const dashboardDir  = path.join(__dirname, '../reports/dashboards');
const now           = new Date();
const pad           = n => String(n).padStart(2, '0');
const stamp         = `${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`;
const dashboardFile = path.join(dashboardDir, `dashboard-deviation-${stamp}.html`);
const indexFile     = path.join(dashboardDir, 'index.html');

if (!fs.existsSync(resultsFile)) { console.error('No results.json found. Run: npx playwright test'); process.exit(1); }
if (!fs.existsSync(dashboardDir)) fs.mkdirSync(dashboardDir, { recursive: true });

const EXPECTED_DEVIATIONS = [
    'Applicant taken PL with amount > 20000 taken in between 0 to 90 days',
    'Number of Inquiries in last 30 Days is greater than 3',
    'Number of Inquiries in last 90 Days is greater than 6',
    '>30 dpd in last 6 month',
    'Name Mismatch',
    'Vintage Norms Not met',
    'Tradeline with tag "PURCHASED" In latest 24 Month',
    'Document-Financials(Audited/Prov) not shared/waiver',
    'Age > 70 of Applicant and Coapplicant/ Guarantor (internal/External)',
    'GEO limit >50-75 Kms',
    'GEO limit Above 75 kms',
    'Repeat Funding',
    'Exposure',
    'Exposure',
    'Negative Area',
    'Moratorium days is in range of 30 to 60 days',
    'Moratorium days is in range >60',
    'Tenure is greater than 60 months < 72 months',
    'Caution Profile',
    'Repayment mode is not E-Nach/NACH/ACH/ECS Standing Instruction',
    'Political Exposure',
    'existing customers account is tagged with derogatory remarks (bad debt, repo, account sold, write off, restructured, wilful default, termination loss, Suit file) as mentioned',
    "Applicant/Co-applicant/Guarantor's contract status is written off/Repo, wilful default, settled, Termination loss, Disposal Flag, Bad debt Flag, Suit Filed Flag in MMFSL system as a applicant and co-applicant capacity in previous contracts.",
    "Applicant/Co-applicant/Guarantor's contract status in previous contract as a guarantor capacity is not satisfactory.",
    'CIBIL:Entities with loss asset, doubtful asset, substandard asset in the last 3 years. No willful defaulter. Sub to :- ETR/GTR/ATR track in last 12 months',
    'If any party to agreement having any Blood Relationship with Loss booked MMFSL contract as Co Applicant or Guarantor.',
];

// ── Extract attachments from results.json ────────────────────────────────────
const data = JSON.parse(fs.readFileSync(resultsFile, 'utf-8'));

let actualRecords = null;
let missingSet    = new Set();
let overallStatus = 'unknown';
let durationSec   = '0.0';

function findDeviationTest(suites) {
    for (const suite of suites) {
        if (suite.specs) {
            for (const spec of suite.specs) {
                if (spec.title && spec.title.includes('deviation records exist')) {
                    const result = spec.tests?.[0]?.results?.[0] ?? {};
                    overallStatus = result.status ?? 'unknown';
                    durationSec   = ((result.duration ?? 0) / 1000).toFixed(1);

                    for (const att of result.attachments ?? []) {
                        if (att.name === 'actual-deviation-records' && att.body) {
                            const decoded = Buffer.from(att.body, 'base64').toString('utf-8');
                            actualRecords = JSON.parse(decoded).records ?? [];
                        }
                        if (att.name === 'missing-deviations' && att.body) {
                            const decoded = Buffer.from(att.body, 'base64').toString('utf-8');
                            (JSON.parse(decoded).missing ?? []).forEach(m => missingSet.add(m));
                        }
                    }
                    return true;
                }
            }
        }
        if (suite.suites && findDeviationTest(suite.suites)) return true;
    }
    return false;
}
findDeviationTest(data.suites ?? []);

if (!actualRecords) {
    console.error('Could not find deviation test results in results.json. Re-run the test first.');
    process.exit(1);
}

// ── Build per-deviation rows ─────────────────────────────────────────────────
// Track how many times each description has been consumed (for the duplicate Exposure)
const consumedCount = {};
const rows = EXPECTED_DEVIATIONS.map((desc, idx) => {
    consumedCount[desc] = (consumedCount[desc] ?? 0) + 1;
    const occurrencesInActual = actualRecords.filter(r => r === desc).length;
    const found = occurrencesInActual >= consumedCount[desc];
    return {
        'No.':                 idx + 1,
        'Deviation Description': desc,
        'Object':              'Deviation_Master__c',
        'Field':               'Deviation_Description__c',
        'Status':              found ? 'PASS' : 'FAIL',
        'Remarks':             found ? 'Record exists in sandbox' : 'Record NOT found in sandbox',
    };
});

const passed = rows.filter(r => r['Status'] === 'PASS').length;
const failed = rows.filter(r => r['Status'] === 'FAIL').length;
const total  = rows.length;
const pct    = total > 0 ? Math.round((passed / total) * 100) : 0;

// ── Excel Export ──────────────────────────────────────────────────────────────
const wb = XLSX.utils.book_new();

// Sheet 1 — per-deviation results
const ws = XLSX.utils.json_to_sheet(rows);
ws['!cols'] = [
    { wch: 5  },   // No.
    { wch: 90 },   // Deviation Description
    { wch: 25 },   // Object
    { wch: 28 },   // Field
    { wch: 10 },   // Status
    { wch: 35 },   // Remarks
];
XLSX.utils.book_append_sheet(wb, ws, 'Deviation Records');

// Sheet 2 — summary
const summaryData = [
    { Metric: 'Total Deviations', Value: total   },
    { Metric: 'Found (PASS)',     Value: passed  },
    { Metric: 'Missing (FAIL)',   Value: failed  },
    { Metric: 'Pass Rate',        Value: `${pct}%` },
    { Metric: 'Object',           Value: 'Deviation_Master__c' },
    { Metric: 'Field',            Value: 'Deviation_Description__c' },
    { Metric: 'Sandbox',          Value: 'mmfsl--fesqa' },
    { Metric: 'Run Date',         Value: now.toLocaleString() },
];
const wsSummary = XLSX.utils.json_to_sheet(summaryData);
wsSummary['!cols'] = [{ wch: 20 }, { wch: 40 }];
XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary');

const reportsDir = path.join(__dirname, '../reports');
if (!fs.existsSync(reportsDir)) fs.mkdirSync(reportsDir, { recursive: true });
XLSX.writeFile(wb, outputExcel);
console.log(`Excel saved → ${outputExcel}`);

// ── Dashboard HTML ────────────────────────────────────────────────────────────
const gaugeOffset = 251 - (251 * pct / 100);
const gaugeColor  = pct === 100 ? '#22c55e' : pct >= 70 ? '#f59e0b' : '#ef4444';

const tableRows = rows.map(r => {
    const isPass = r['Status'] === 'PASS';
    const badge  = isPass
        ? `<span style="background:#22c55e;color:#fff;padding:2px 10px;border-radius:20px;font-size:12px;font-weight:600;">✓ PASS</span>`
        : `<span style="background:#ef4444;color:#fff;padding:2px 10px;border-radius:20px;font-size:12px;font-weight:600;">✗ FAIL</span>`;
    return `<tr>
        <td style="padding:11px 16px;border-bottom:1px solid #f1f5f9;color:#64748b;text-align:center;">${r['No.']}</td>
        <td style="padding:11px 16px;border-bottom:1px solid #f1f5f9;color:#334155;">${r['Deviation Description']}</td>
        <td style="padding:11px 16px;border-bottom:1px solid #f1f5f9;text-align:center;">${badge}</td>
        <td style="padding:11px 16px;border-bottom:1px solid #f1f5f9;color:${isPass ? '#64748b' : '#ef4444'};font-size:12px;">${r['Remarks']}</td>
    </tr>`;
}).join('');

const dashHtml = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8"/>
    <meta name="viewport" content="width=device-width,initial-scale=1"/>
    <title>Deviation Master Records — ${stamp}</title>
    <style>
        * { box-sizing:border-box; margin:0; padding:0; }
        body { font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif; background:#f1f5f9; color:#1e293b; }
        .header { background:linear-gradient(135deg,#0f172a 0%,#1e3a5f 100%); color:#fff; padding:28px 40px; display:flex; justify-content:space-between; align-items:center; }
        .header h1 { font-size:22px; font-weight:700; }
        .header p  { font-size:13px; opacity:0.6; margin-top:3px; }
        .header a  { color:#93c5fd; font-size:13px; text-decoration:none; border:1px solid rgba(147,197,253,0.4); padding:6px 14px; border-radius:6px; }
        .content { max-width:1200px; margin:32px auto; padding:0 24px; }
        .cards { display:grid; grid-template-columns:repeat(4,1fr); gap:16px; margin-bottom:28px; }
        .card { background:#fff; border-radius:12px; padding:20px 24px; box-shadow:0 1px 4px rgba(0,0,0,0.08); }
        .card .lbl { font-size:11px; color:#94a3b8; font-weight:600; text-transform:uppercase; letter-spacing:.5px; }
        .card .val { font-size:36px; font-weight:700; margin-top:6px; }
        .gauge { background:#fff; border-radius:12px; padding:16px 24px; box-shadow:0 1px 4px rgba(0,0,0,0.08); display:flex; flex-direction:column; align-items:center; justify-content:center; }
        .gauge .lbl { font-size:11px; color:#94a3b8; font-weight:600; text-transform:uppercase; letter-spacing:.5px; margin-bottom:6px; }
        .table-wrap { background:#fff; border-radius:12px; box-shadow:0 1px 4px rgba(0,0,0,0.08); overflow:hidden; }
        .table-title { padding:16px 20px; border-left:4px solid #6366f1; font-weight:600; font-size:15px; color:#1e293b; display:flex; justify-content:space-between; align-items:center; }
        .table-title span { font-size:13px; color:#64748b; font-weight:400; }
        table { width:100%; border-collapse:collapse; }
        thead tr { background:#f8fafc; }
        th { padding:10px 16px; font-size:11px; color:#94a3b8; font-weight:600; text-transform:uppercase; letter-spacing:.5px; }
        th:first-child,th:nth-child(3) { text-align:center; }
        th:nth-child(2),th:last-child { text-align:left; }
    </style>
</head>
<body>
<div class="header">
    <div>
        <h1>Deviation Master — Record Verification</h1>
        <p>Object: Deviation_Master__c &nbsp;·&nbsp; Sandbox: mmfsl--fesqa &nbsp;·&nbsp; Run: ${now.toLocaleString()}</p>
    </div>
    <a href="index.html">← All Runs</a>
</div>
<div class="content">
    <div class="cards">
        <div class="card"><div class="lbl">Total Deviations</div><div class="val" style="color:#1e293b;">${total}</div></div>
        <div class="card"><div class="lbl">Found (Pass)</div><div class="val" style="color:#22c55e;">${passed}</div></div>
        <div class="card"><div class="lbl">Missing (Fail)</div><div class="val" style="color:#ef4444;">${failed}</div></div>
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
        <div class="table-title">
            Deviation Description Results
            <span>${passed} found &nbsp;|&nbsp; ${failed} missing &nbsp;|&nbsp; ${total} total</span>
        </div>
        <table>
            <thead><tr>
                <th style="width:50px;">#</th>
                <th>Deviation Description</th>
                <th style="width:110px;">Status</th>
                <th>Remarks</th>
            </tr></thead>
            <tbody>${tableRows}</tbody>
        </table>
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
    if (fname.includes('deviation')) return `Deviation Master — ${fname.replace('dashboard-deviation-','').replace('.html','').replace(/_/g,' ')}`;
    if (fname.includes('pd-ui'))     return `Personal Discussion UI — ${fname.replace('dashboard-pd-ui-','').replace('.html','').replace(/_/g,' ')}`;
    const m = fname.match(/dashboard-(\d{4}-\d{2}-\d{2})_(\d{2})-(\d{2})-(\d{2})\.html/);
    return m ? `${m[1]}  ${m[2]}:${m[3]}:${m[4]}` : fname;
}

const indexRows = allFiles.map((f, i) => {
    const isLatest  = i === 0;
    const tag       = f.includes('deviation') ? '🟣 Deviation' : f.includes('pd-ui') ? '🔵 PD UI' : '🟢 API';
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
