import { saveSalesforceSession } from './sfAuth';
import fs from 'fs';
import path from 'path';

export default async function globalSetup() {
    const authDir = path.join(__dirname, '../.auth');
    if (!fs.existsSync(authDir)) fs.mkdirSync(authDir, { recursive: true });
    await saveSalesforceSession('fesqa');
}
