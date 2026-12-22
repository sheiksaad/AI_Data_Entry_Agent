"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const client_1 = __importDefault(require("./prisma/client"));
const auth_routes_1 = __importDefault(require("./routes/auth.routes"));
const dataset_routes_1 = __importDefault(require("./routes/dataset.routes"));
const row_routes_1 = __importDefault(require("./routes/row.routes"));
const agent_routes_1 = __importDefault(require("./routes/agent.routes"));
dotenv_1.default.config();
const app = (0, express_1.default)();
const PORT = process.env.PORT || 5000;
app.use((0, cors_1.default)({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
}));
app.use(express_1.default.json());
app.get('/api/health', async (req, res) => {
    try {
        await client_1.default.$queryRaw `SELECT 1`;
        res.json({ status: 'ok', db: 'connected' });
    }
    catch (error) {
        res.status(500).json({ status: 'error', db: 'disconnected' });
    }
});
app.use('/api/auth', auth_routes_1.default);
app.use('/api/datasets', dataset_routes_1.default);
app.use('/api/datasets/:id/rows', row_routes_1.default);
app.use('/api/datasets/:id/agent', agent_routes_1.default);
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
