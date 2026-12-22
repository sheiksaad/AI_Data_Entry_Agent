import { Router } from 'express';
import { addRow, updateRow, deleteRow, bulkAddRows } from '../controllers/row.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router({ mergeParams: true });

router.use(authenticate);

router.post('/', addRow);
router.post('/bulk', bulkAddRows);
router.put('/:rowId', updateRow);
router.delete('/:rowId', deleteRow);

export default router;