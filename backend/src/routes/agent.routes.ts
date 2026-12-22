import { Router } from 'express';
import { agentCommand, getAgentLogs } from '../controllers/agent.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router({ mergeParams: true });

router.use(authenticate);

router.post('/command', agentCommand);
router.get('/logs', getAgentLogs);

export default router;