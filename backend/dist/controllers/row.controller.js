"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.bulkAddRows = exports.deleteRow = exports.updateRow = exports.addRow = void 0;
const client_1 = __importDefault(require("../prisma/client"));
const addRow = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const { data } = req.body;
        const dataset = await client_1.default.dataset.findFirst({
            where: { id, userId },
            include: { columns: true },
        });
        if (!dataset) {
            res.status(404).json({ message: 'Dataset nahi mila' });
            return;
        }
        // Required columns validate karo
        // const requiredCols = dataset.columns.filter((c) => c.required);
        // for (const col of requiredCols) {
        //     if (!data[col.name] && data[col.name] !== 0) {
        //         res.status(400).json({ message: `"${col.name}" required hai` });
        //         return;
        //     }
        // }
        const row = await client_1.default.row.create({
            data: { datasetId: id, data },
        });
        res.status(201).json({ message: 'Row add ho gayi!', row });
    }
    catch (error) {
        console.error('addRow error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.addRow = addRow;
const updateRow = async (req, res) => {
    try {
        const { id, rowId } = req.params;
        const userId = req.user.id;
        const { data } = req.body;
        const dataset = await client_1.default.dataset.findFirst({ where: { id, userId } });
        if (!dataset) {
            res.status(404).json({ message: 'Dataset nahi mila' });
            return;
        }
        const row = await client_1.default.row.findFirst({ where: { id: rowId, datasetId: id } });
        if (!row) {
            res.status(404).json({ message: 'Row nahi mili' });
            return;
        }
        const updated = await client_1.default.row.update({
            where: { id: rowId },
            data: { data },
        });
        res.json({ message: 'Row update ho gayi!', row: updated });
    }
    catch (error) {
        console.error('updateRow error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.updateRow = updateRow;
const deleteRow = async (req, res) => {
    try {
        const { id, rowId } = req.params;
        const userId = req.user.id;
        const dataset = await client_1.default.dataset.findFirst({ where: { id, userId } });
        if (!dataset) {
            res.status(404).json({ message: 'Dataset nahi mila' });
            return;
        }
        await client_1.default.row.delete({ where: { id: rowId } });
        res.json({ message: 'Row delete ho gayi!' });
    }
    catch (error) {
        console.error('deleteRow error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.deleteRow = deleteRow;
const bulkAddRows = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const { rows } = req.body;
        const dataset = await client_1.default.dataset.findFirst({ where: { id, userId } });
        if (!dataset) {
            res.status(404).json({ message: 'Dataset nahi mila' });
            return;
        }
        const created = await client_1.default.$transaction(rows.map((data) => client_1.default.row.create({ data: { datasetId: id, data } })));
        res.status(201).json({ message: `${created.length} rows add ho gayi!`, rows: created });
    }
    catch (error) {
        console.error('bulkAddRows error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.bulkAddRows = bulkAddRows;
