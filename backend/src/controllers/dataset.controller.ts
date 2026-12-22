import { Response } from 'express';
import prisma from '../prisma/client';
import { AuthRequest, CreateDatasetBody, UpdateDatasetBody } from '../types';

export const createDataset = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const { name, description, columns } = req.body as CreateDatasetBody;
        const userId = req.user!.id;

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

        const dataset = await prisma.dataset.create({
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
    } catch (error) {
        console.error('createDataset error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

export const getAllDatasets = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const userId = req.user!.id;

        const datasets = await prisma.dataset.findMany({
            where: { userId },
            include: {
                columns: { orderBy: { order: 'asc' } },
                _count: { select: { rows: true } },
            },
            orderBy: { createdAt: 'desc' },
        });

        res.json({ datasets });
    } catch (error) {
        console.error('getAllDatasets error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

export const getDatasetById = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const { id } = req.params as { id: string };
        const userId = req.user!.id;

        const dataset = await prisma.dataset.findFirst({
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
    } catch (error) {
        console.error('getDatasetById error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

export const updateDataset = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const { id } = req.params as { id: string };
        const userId = req.user!.id;
        const { name, description } = req.body as UpdateDatasetBody;

        const existing = await prisma.dataset.findFirst({ where: { id, userId } });
        if (!existing) {
            res.status(404).json({ message: 'Dataset nahi mila' });
            return;
        }

        const updated = await prisma.dataset.update({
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
    } catch (error) {
        console.error('updateDataset error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

export const deleteDataset = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const { id } = req.params as { id: string };
        const userId = req.user!.id;

        const existing = await prisma.dataset.findFirst({ where: { id, userId } });
        if (!existing) {
            res.status(404).json({ message: 'Dataset nahi mila' });
            return;
        }

        await prisma.dataset.delete({ where: { id } });

        res.json({ message: 'Dataset delete ho gaya!' });
    } catch (error) {
        console.error('deleteDataset error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

export const addColumn = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const { id } = req.params as { id: string };
        const userId = req.user!.id;
        const { name, type, required } = req.body;

        const dataset = await prisma.dataset.findFirst({
            where: { id, userId },
            include: { columns: true },
        });

        if (!dataset) {
            res.status(404).json({ message: 'Dataset nahi mila' });
            return;
        }

        const nameExists = dataset.columns.some(
            (c) => c.name.toLowerCase() === name.toLowerCase().trim()
        );
        if (nameExists) {
            res.status(400).json({ message: 'Yeh column name pehle se exist karta hai' });
            return;
        }

        const maxOrder = dataset.columns.reduce(
            (max, col) => Math.max(max, col.order), 0
        );

        const column = await prisma.column.create({
            data: {
                name: name.trim(),
                type: type ?? 'TEXT',
                required: required ?? false,
                order: maxOrder + 1,
                datasetId: id,
            },
        });

        res.status(201).json({ message: 'Column add ho gaya!', column });
    } catch (error) {
        console.error('addColumn error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

export const deleteColumn = async (
    req: AuthRequest,
    res: Response
): Promise<void> => {
    try {
        const { id, columnId } = req.params as { id: string; columnId: string };
        const userId = req.user!.id;

        const dataset = await prisma.dataset.findFirst({ where: { id, userId } });
        if (!dataset) {
            res.status(404).json({ message: 'Dataset nahi mila' });
            return;
        }

        const column = await prisma.column.findFirst({
            where: { id: columnId, datasetId: id },
        });
        if (!column) {
            res.status(404).json({ message: 'Column nahi mila' });
            return;
        }

        await prisma.column.delete({ where: { id: columnId } });

        res.json({ message: 'Column delete ho gaya!' });
    } catch (error) {
        console.error('deleteColumn error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};