import { saveSalesforceSession, saveLoginAsSession, SF_CM_C1_STORAGE_STATE, SF_APPROVER_STORAGE_STATE } from './sfAuth';
import fs from 'fs';
import path from 'path';

// Credit Manager C1 user — User_Branch__c Work_Contract__c = 'C1', UserRole = 'Credit Manager'
const CM_C1_USER_ID = process.env.CM_C1_USER_ID ?? '00572000008YErxAAG';

// Credit_Approver__c on AF-20260507-144700 — Ashutosh Pashte, Work_Contract__c = 'C1', UserRole = 'Credit Underwriter'
const APPROVER_USER_ID = process.env.APPROVER_USER_ID ?? '00572000009GPADAA4';

export default async function globalSetup() {
    const authDir = path.join(__dirname, '../.auth');
    if (!fs.existsSync(authDir)) fs.mkdirSync(authDir, { recursive: true });

    await saveSalesforceSession('fesqa');
    await saveLoginAsSession(CM_C1_USER_ID, SF_CM_C1_STORAGE_STATE, 'fesqa');
    await saveLoginAsSession(APPROVER_USER_ID, SF_APPROVER_STORAGE_STATE, 'fesqa');
}
