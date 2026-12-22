"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAgentLogs = exports.agentCommand = void 0;
const generative_ai_1 = require("@google/generative-ai");
const client_1 = __importDefault(require("../prisma/client"));
const genAI = new generative_ai_1.GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const MODELS_TO_TRY = [
    'gemini-3.5-flash-lite',
    'gemini-2.5-flash-lite',
    'gemini-2.0-flash-001',
];
const getModel = (modelName) => genAI.getGenerativeModel({
    model: modelName,
    generationConfig: { responseMimeType: 'application/json' },
});
const sendMessageWithFallback = async (history, systemPrompt, command) => {
    let lastError;
    for (const modelName of MODELS_TO_TRY) {
        const maxAttempts = 2;
        for (let attempt = 1; attempt <= maxAttempts; attempt++) {
            try {
                const model = getModel(modelName);
                const chat = model.startChat({
                    history: [
                        { role: 'user', parts: [{ text: systemPrompt }] },
                        { role: 'model', parts: [{ text: '{"action": "error", "message": "ready"}' }] },
                        ...history,
                    ],
                });
                const result = await chat.sendMessage(command);
                console.log(`✓ Success with model: ${modelName}`);
                return result.response.text().trim();
            }
            catch (err) {
                lastError = err;
                const status = err?.status;
                // 404 = model available nahi — retry karna faltu hai, turant agle model pe jao
                if (status === 404) {
                    console.log(`${modelName} available nahi hai, agle model pe switch...`);
                    break;
                }
                // 503/429 = busy hai — thodi der retry karo, phir switch karo
                if (status === 503 || status === 429) {
                    console.log(`${modelName} busy hai (attempt ${attempt}/${maxAttempts})...`);
                    if (attempt < maxAttempts) {
                        await new Promise((r) => setTimeout(r, 1500));
                        continue;
                    }
                    break;
                }
                // Koi aur error (auth, bad request, etc) — turant throw karo
                throw err;
            }
        }
    }
    throw lastError;
};
const buildSystemPrompt = (datasetName, columns, existingRows) => {
    const colDetails = columns
        .map((c) => `- "${c.name}" (type: ${c.type}${c.required ? ', REQUIRED' : ', optional'})`)
        .join('\n');
    const rowsSummary = existingRows.length > 0
        ? existingRows
            .slice(0, 10)
            .map((r, i) => `  Row ${i + 1} [id:${r.id}]: ${JSON.stringify(r.data)}`)
            .join('\n')
        : '  (koi rows nahi hain abhi)';
    return `Tu ek AI Data Entry Agent hai jo multiple operations kar sakta hai.

Dataset: "${datasetName}"
Columns:
${colDetails}

Current Rows (last 10):
${rowsSummary}

OPERATIONS jo tu kar sakta hai — hamesha sirf valid JSON return kar:

1. ADD rows:
{"action": "add", "rows": [{"ColName": "value"}, ...]}

2. EDIT row (row id se):
{"action": "edit", "rowId": "row_id_here", "data": {"ColName": "new_value"}}

3. DELETE row:
{"action": "delete", "rowId": "row_id_here"}

4. UNDO last action:
{"action": "undo"}

5. Error (command samajh na aaye):
{"action": "error", "message": "explanation"}

RULES:
- Sirf raw JSON return karo — koi markdown, koi explanation nahi
- Column names EXACTLY match karein (case-sensitive)
- NUMBER mein sirf number, BOOLEAN mein true/false, DATE mein YYYY-MM-DD
- "undo karo" / "wapas karo" / "last entry hatao" = undo action
- "X ko edit karo" = edit action, row id current rows se dhundho
- "X ko delete karo" = delete action
- Agar row id clearly identify na ho sake toh error return karo

EXAMPLES:
User: "Ahmed add karo, age 28"
{"action": "add", "rows": [{"Name": "Ahmed", "Age": 28}]}

User: "5 rows add karo engineers ki"
{"action": "add", "rows": [{"Name": "Ali", "Role": "Engineer"}, {"Name": "Sara", "Role": "Engineer"}, {"Name": "Usman", "Role": "Engineer"}, {"Name": "Fatima", "Role": "Engineer"}, {"Name": "Hassan", "Role": "Engineer"}]}

User: "pehli row edit karo, age 30 karo"
{"action": "edit", "rowId": "actual_row_id", "data": {"Age": 30}}

User: "last row delete karo"
{"action": "delete", "rowId": "last_row_id"}

User: "undo karo"
{"action": "undo"}`;
};
const agentCommand = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const { command, conversationHistory = [] } = req.body;
        if (!command || !command.trim()) {
            res.status(400).json({ message: 'Command required hai' });
            return;
        }
        const dataset = await client_1.default.dataset.findFirst({
            where: { id, userId },
            include: {
                columns: { orderBy: { order: 'asc' } },
                rows: { orderBy: { createdAt: 'desc' }, take: 10 },
            },
        });
        if (!dataset) {
            res.status(404).json({ message: 'Dataset nahi mila' });
            return;
        }
        const systemPrompt = buildSystemPrompt(dataset.name, dataset.columns, dataset.rows);
        const history = conversationHistory.slice(-6).map((msg) => ({
            role: msg.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: msg.content }],
        }));
        const rawText = await sendMessageWithFallback(history, systemPrompt, command);
        let parsed;
        try {
            const cleaned = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
            parsed = JSON.parse(cleaned);
        }
        catch {
            res.status(422).json({ message: 'AI response parse nahi hua', raw: rawText });
            return;
        }
        const action = parsed.action;
        // ─── ADD ───────────────────────────────────────────
        if (action === 'add') {
            const rowsToInsert = Array.isArray(parsed.rows)
                ? parsed.rows
                : [parsed.rows];
            if (rowsToInsert.length === 0) {
                res.status(422).json({ message: 'Koi rows nahi bani' });
                return;
            }
            const createdRows = await client_1.default.$transaction(rowsToInsert.map((data) => client_1.default.row.create({ data: { datasetId: id, data } })));
            await client_1.default.agentLog.create({
                data: {
                    command,
                    result: `${createdRows.length} row(s) add ki`,
                    rowsAdded: createdRows.length,
                    datasetId: id,
                },
            });
            res.status(201).json({
                action: 'add',
                message: `✓ ${createdRows.length} row${createdRows.length > 1 ? 's' : ''} add ho ${createdRows.length > 1 ? 'gayin' : 'gayi'}!`,
                rows: createdRows,
                rowsAdded: createdRows.length,
            });
            return;
        }
        // ─── EDIT ──────────────────────────────────────────
        if (action === 'edit') {
            const { rowId, data } = parsed;
            const existingRow = await client_1.default.row.findFirst({
                where: { id: rowId, datasetId: id },
            });
            if (!existingRow) {
                res.status(404).json({ message: 'Row nahi mili edit ke liye' });
                return;
            }
            const mergedData = { ...existingRow.data, ...data };
            const updatedRow = await client_1.default.row.update({
                where: { id: rowId },
                data: { data: mergedData },
            });
            await client_1.default.agentLog.create({
                data: {
                    command,
                    result: `Row ${rowId} edit hui`,
                    rowsAdded: 0,
                    datasetId: id,
                },
            });
            res.json({
                action: 'edit',
                message: '✓ Row update ho gayi!',
                row: updatedRow,
            });
            return;
        }
        // ─── DELETE ────────────────────────────────────────
        if (action === 'delete') {
            const { rowId } = parsed;
            const existingRow = await client_1.default.row.findFirst({
                where: { id: rowId, datasetId: id },
            });
            if (!existingRow) {
                res.status(404).json({ message: 'Row nahi mili delete ke liye' });
                return;
            }
            await client_1.default.row.delete({ where: { id: rowId } });
            await client_1.default.agentLog.create({
                data: {
                    command,
                    result: `Row ${rowId} delete hui`,
                    rowsAdded: 0,
                    datasetId: id,
                },
            });
            res.json({
                action: 'delete',
                message: '✓ Row delete ho gayi!',
                rowId,
            });
            return;
        }
        // ─── UNDO ──────────────────────────────────────────
        if (action === 'undo') {
            const lastLog = await client_1.default.agentLog.findFirst({
                where: { datasetId: id },
                orderBy: { createdAt: 'desc' },
            });
            if (!lastLog) {
                res.json({ action: 'undo', message: 'Koi previous action nahi mila undo karne ke liye' });
                return;
            }
            if (lastLog.rowsAdded > 0) {
                const rowsToDelete = await client_1.default.row.findMany({
                    where: { datasetId: id },
                    orderBy: { createdAt: 'desc' },
                    take: lastLog.rowsAdded,
                });
                await client_1.default.$transaction(rowsToDelete.map((r) => client_1.default.row.delete({ where: { id: r.id } })));
                await client_1.default.agentLog.delete({ where: { id: lastLog.id } });
                res.json({
                    action: 'undo',
                    message: `↩ Undo ho gaya! ${rowsToDelete.length} row${rowsToDelete.length > 1 ? 's' : ''} wapas hata di`,
                    deletedRowIds: rowsToDelete.map((r) => r.id),
                });
                return;
            }
            await client_1.default.agentLog.delete({ where: { id: lastLog.id } });
            res.json({ action: 'undo', message: '↩ Last action undo ho gaya!' });
            return;
        }
        // ─── ERROR ─────────────────────────────────────────
        if (action === 'error') {
            res.status(422).json({ message: parsed.message || 'Command samajh nahi aaya' });
            return;
        }
        res.status(422).json({ message: 'Unknown action' });
    }
    catch (error) {
        console.error('Agent error:', error);
        if (error?.message?.includes('API key')) {
            res.status(500).json({ message: 'Gemini API key galat hai' });
            return;
        }
        if (error?.status === 503 || error?.status === 429) {
            res.status(503).json({ message: 'Saare AI models abhi busy hain, 1-2 minute baad try karo' });
            return;
        }
        res.status(500).json({ message: 'Server error' });
    }
};
exports.agentCommand = agentCommand;
const getAgentLogs = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const dataset = await client_1.default.dataset.findFirst({ where: { id, userId } });
        if (!dataset) {
            res.status(404).json({ message: 'Dataset nahi mila' });
            return;
        }
        const logs = await client_1.default.agentLog.findMany({
            where: { datasetId: id },
            orderBy: { createdAt: 'desc' },
            take: 50,
        });
        res.json({ logs });
    }
    catch {
        res.status(500).json({ message: 'Server error' });
    }
};
exports.getAgentLogs = getAgentLogs;
