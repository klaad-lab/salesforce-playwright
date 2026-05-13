import {
    Reporter,
    TestCase,
    TestResult,
    FullResult,
    Suite,
} from '@playwright/test/reporter';
import https from 'https';
import http from 'http';

interface TestSummary {
    passed: number;
    failed: number;
    skipped: number;
    total: number;
    durationMs: number;
    failures: Array<{ title: string; error: string }>;
}

function postJson(url: string, payload: object): Promise<void> {
    return new Promise((resolve, reject) => {
        const body = JSON.stringify(payload);
        const parsed = new URL(url);
        const lib = parsed.protocol === 'https:' ? https : http;
        const req = lib.request(
            { hostname: parsed.hostname, path: parsed.pathname + parsed.search, method: 'POST',
              headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) } },
            res => {
                let data = '';
                res.on('data', c => data += c);
                res.on('end', () => {
                    if (res.statusCode && res.statusCode >= 400) {
                        reject(new Error(`Slack webhook returned ${res.statusCode}: ${data}`));
                    } else {
                        resolve();
                    }
                });
            }
        );
        req.on('error', reject);
        req.write(body);
        req.end();
    });
}

class SlackReporter implements Reporter {
    private webhookUrl: string = '';
    private summary: TestSummary = {
        passed: 0, failed: 0, skipped: 0, total: 0, durationMs: 0, failures: [],
    };
    private startTime: number = 0;

    onBegin(_config: unknown, _suite: Suite) {
        this.webhookUrl = process.env.SLACK_WEBHOOK_URL ?? '';
        this.startTime  = Date.now();
    }

    onTestEnd(test: TestCase, result: TestResult) {
        this.summary.total++;
        if (result.status === 'passed')  this.summary.passed++;
        if (result.status === 'failed')  this.summary.failed++;
        if (result.status === 'skipped') this.summary.skipped++;
        if (result.status === 'failed') {
            const msg   = result.errors?.[0]?.message ?? 'Unknown error';
            const short = msg.replace(/\n\s+at .*/g, '').slice(0, 400);
            this.summary.failures.push({
                title: test.titlePath().slice(1).join(' › '),
                error: short,
            });
        }
    }

    async onEnd(result: FullResult) {
        if (!this.webhookUrl) return;

        this.summary.durationMs = Date.now() - this.startTime;
        const { passed, failed, skipped, total, durationMs, failures } = this.summary;
        const duration    = `${(durationMs / 1000).toFixed(1)}s`;
        const statusEmoji = failed > 0 ? '🔴' : '🟢';
        const statusText  = failed > 0 ? 'FAILED' : 'PASSED';
        const runDate     = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });

        // Build failure lines (max 5)
        let failureText = '';
        if (failures.length > 0) {
            failureText = failures.slice(0, 5)
                .map(f => `• *${f.title}*\n  \`${f.error.split('\n')[0]}\``)
                .join('\n');
            if (failures.length > 5) {
                failureText += `\n_…and ${failures.length - 5} more. Run \`npx playwright show-report\` for full details._`;
            }
        }

        // Slack workflow webhooks accept a plain JSON body — the workflow maps
        // keys to message variables. We send a single "text" key with the full
        // formatted message so the workflow step can forward it as-is.
        const text = [
            `${statusEmoji} *Playwright Test Run — ${statusText}*`,
            `📅 *Date:* ${runDate}   ⏱ *Duration:* ${duration}`,
            '',
            `🟢 Passed: *${passed}*   🔴 Failed: *${failed}*   🟡 Skipped: *${skipped}*   📊 Total: *${total}*`,
            ...(failureText ? ['', '*❌ Failed Tests*', failureText] : []),
            '',
            '_Salesforce Playwright Suite_',
        ].join('\n');

        try {
            await postJson(this.webhookUrl, { text });
            console.log(`[SlackReporter] Summary posted — ${statusText}`);
        } catch (err) {
            console.error('[SlackReporter] Failed to post to Slack webhook:', err);
        }
    }
}

export default SlackReporter;
