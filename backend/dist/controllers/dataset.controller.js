"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteColumn = exports.addColumn = exports.deleteDataset = exports.updateDataset = exports.getDatasetById = exports.getAllDatasets = exports.createDataset = void 0;
const client_1 = __importDefault(require("../prisma/client"));
const createDataset = async (req, res) => {
    try {
        const { name, description, columns } = req.body;
        const userId = req.user.id;
        if (!name || !name.trim()) {
            res.status(400).json({ message: 'Dataset ka naam required hai' });
            return;
        }
        if (!columns || columns.length === 0) {
            res.status(400).json({ message: 'Kam az kam ek column zaroor hona chahiye' });
            return;
        }
        const columnNames = columns.map((c) => c.name.toLowerCase().trim());
        const hasDuplicates = columnNames.length !== new Set(columnNames).size;
        if (hasDuplicates) {
            res.status(400).json({ message: 'Column names duplicate nahi ho sakte' });
            return;
        }
        const dataset = await client_1.default.dataset.create({
            data: {
                name: name.trim(),
                description: description?.trim(),
                userId,
                columns: {
                    create: columns.map((col) => ({
                        name: col.name.trim(),
                        type: col.type,
                        required: col.required ?? false,
                        order: col.order,
                    })),
                },
            },
            include: {
                columns: { orderBy: { order: 'asc' } },
                _count: { select: { rows: true } },
            },
        });
        res.status(201).json({
            message: 'Dataset ban gaya!',
            dataset,
        });
    }
    catch (error) {
        console.error('createDataset error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.createDataset = createDataset;
const getAllDatasets = async (req, res) => {
    try {
        const userId = req.user.id;
        const datasets = await client_1.default.dataset.findMany({
            where: { userId },
            include: {
                columns: { orderBy: { order: 'asc' } },
                _count: { select: { rows: true } },
            },
            orderBy: { createdAt: 'desc' },
        });
        res.json({ datasets });
    }
    catch (error) {
        console.error('getAllDatasets error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.getAllDatasets = getAllDatasets;
const getDatasetById = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const dataset = await client_1.default.dataset.findFirst({
            where: { id, userId },
            include: {
                columns: { orderBy: { order: 'asc' } },
                rows: { orderBy: { createdAt: 'desc' } },
                _count: { select: { rows: true } },
            },
        });
        if (!dataset) {
            res.status(404).json({ message: 'Dataset nahi mila' });
            return;
        }
        res.json({ dataset });
    }
    catch (error) {
        console.error('getDatasetById error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.getDatasetById = getDatasetById;
const updateDataset = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const { name, description } = req.body;
        const existing = await client_1.default.dataset.findFirst({ where: { id, userId } });
        if (!existing) {
            res.status(404).json({ message: 'Dataset nahi mila' });
            return;
        }
        const updated = await client_1.default.dataset.update({
            where: { id },
            data: {
                ...(name && { name: name.trim() }),
                ...(description !== undefined && { description: description.trim() }),
            },
            include: {
                columns: { orderBy: { order: 'asc' } },
                _count: { select: { rows: true } },
            },
        });
        res.json({ message: 'Dataset update ho gaya!', dataset: updated });
    }
    catch (error) {
        console.error('updateDataset error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.updateDataset = updateDataset;
const deleteDataset = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const existing = await client_1.default.dataset.findFirst({ where: { id, userId } });
        if (!existing) {
            res.status(404).json({ message: 'Dataset nahi mila' });
            return;
        }
        await client_1.default.dataset.delete({ where: { id } });
        res.json({ message: 'Dataset delete ho gaya!' });
    }
    catch (error) {
        console.error('deleteDataset error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.deleteDataset = deleteDataset;
const addColumn = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const { name, type, required } = req.body;
        const dataset = await client_1.default.dataset.findFirst({
            where: { id, userId },
            include: { columns: true },
        });
        if (!dataset) {
            res.status(404).json({ message: 'Dataset nahi mila' });
            return;
        }
        const nameExists = dataset.columns.some((c) => c.name.toLowerCase() === name.toLowerCase().trim());
        if (nameExists) {
            res.status(400).json({ message: 'Yeh column name pehle se exist karta hai' });
            return;
        }
        const maxOrder = dataset.columns.reduce((max, col) => Math.max(max, col.order), 0);
        const column = await client_1.default.column.create({
            data: {
                name: name.trim(),
                type: type ?? 'TEXT',
                required: required ?? false,
                order: maxOrder + 1,
                datasetId: id,
            },
        });
        res.status(201).json({ message: 'Column add ho gaya!', column });
    }
    catch (error) {
        console.error('addColumn error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.addColumn = addColumn;
const deleteColumn = async (req, res) => {
    try {
        const { id, columnId } = req.params;
        const userId = req.user.id;
        const dataset = await client_1.default.dataset.findFirst({ where: { id, userId } });
        if (!dataset) {
            res.status(404).json({ message: 'Dataset nahi mila' });
            return;
        }
        const column = await client_1.default.column.findFirst({
            where: { id: columnId, datasetId: id },
        });
        if (!column) {
            res.status(404).json({ message: 'Column nahi mila' });
            return;
        }
        await client_1.default.column.delete({ where: { id: columnId } });
        res.json({ message: 'Column delete ho gaya!' });
    }
    catch (error) {
        console.error('deleteColumn error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.deleteColumn = deleteColumn;
