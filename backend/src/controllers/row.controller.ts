import { Response } from 'express';
import prisma from '../prisma/client';
import { AuthRequest } from '../types';

export const addRow = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { id } = req.params as { id: string };
        const userId = req.user!.id;
        const { data } = req.body;

        const dataset = await prisma.dataset.findFirst({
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

        const row = await prisma.row.create({
            data: { datasetId: id, data },
        });

        res.status(201).json({ message: 'Row add ho gayi!', row });
    } catch (error) {
        console.error('addRow error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

export const updateRow = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { id, rowId } = req.params as { id: string; rowId: string };
        const userId = req.user!.id;
        const { data } = req.body;

        const dataset = await prisma.dataset.findFirst({ where: { id, userId } });
        if (!dataset) {
            res.status(404).json({ message: 'Dataset nahi mila' });
            return;
        }

        const row = await prisma.row.findFirst({ where: { id: rowId, datasetId: id } });
        if (!row) {
            res.status(404).json({ message: 'Row nahi mili' });
            return;
        }

        const updated = await prisma.row.update({
            where: { id: rowId },
            data: { data },
        });

        res.json({ message: 'Row update ho gayi!', row: updated });
    } catch (error) {
        console.error('updateRow error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

export const deleteRow = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { id, rowId } = req.params as { id: string; rowId: string };
        const userId = req.user!.id;

        const dataset = await prisma.dataset.findFirst({ where: { id, userId } });
        if (!dataset) {
            res.status(404).json({ message: 'Dataset nahi mila' });
            return;
        }

        await prisma.row.delete({ where: { id: rowId } });

        res.json({ message: 'Row delete ho gayi!' });
    } catch (error) {
        console.error('deleteRow error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

export const bulkAddRows = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const { id } = req.params as { id: string };
        const userId = req.user!.id;
        const { rows } = req.body;

        const dataset = await prisma.dataset.findFirst({ where: { id, userId } });
        if (!dataset) {
            res.status(404).json({ message: 'Dataset nahi mila' });
            return;
        }

        const created = await prisma.$transaction(
            rows.map((data: Record<string, any>) =>
                prisma.row.create({ data: { datasetId: id, data } })
            )
        );

        res.status(201).json({ message: `${created.length} rows add ho gayi!`, rows: created });
    } catch (error) {
        console.error('bulkAddRows error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};