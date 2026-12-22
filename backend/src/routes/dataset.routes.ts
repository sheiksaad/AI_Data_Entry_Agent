import { Router } from 'express';
import {
    createDataset,
    getAllDatasets,
    getDatasetById,
    updateDataset,
    deleteDataset,
    addColumn,
    deleteColumn,
} from '../controllers/dataset.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticate);

router.get('/', getAllDatasets);
router.post('/', createDataset);
router.get('/:id', getDatasetById);
router.put('/:id', updateDataset);
router.delete('/:id', deleteDataset);

router.post('/:id/columns', addColumn);
router.delete('/:id/columns/:columnId', deleteColumn);

export default router;