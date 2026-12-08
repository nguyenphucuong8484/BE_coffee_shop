"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const morgan_1 = __importDefault(require("morgan"));
const routes_1 = __importDefault(require("./routes"));
const error_middleware_1 = require("./middlewares/error.middleware");
const swagger_ui_express_1 = __importDefault(require("swagger-ui-express"));
const swagger_1 = require("./docs/swagger");
const app = (0, express_1.default)();
app.use((0, helmet_1.default)());
app.use((0, cors_1.default)());
app.use(express_1.default.json({ limit: '2mb' }));
app.use((0, morgan_1.default)('dev'));
app.get('/api/health', (_req, res) => {
    res.json({
        success: true,
        message: 'Coffee Shop Backend API is running',
        timestampUtc: new Date().toISOString(),
    });
});
app.use('/api', routes_1.default);
app.use(error_middleware_1.errorMiddleware);
app.use('/api-docs', swagger_ui_express_1.default.serve, swagger_ui_express_1.default.setup(swagger_1.swaggerDocument, {
    customSiteTitle: 'Coffee Shop API Docs',
    swaggerOptions: {
        persistAuthorization: true, // Giữ nguyên token khi F5 trang
    },
}));
exports.default = app;
