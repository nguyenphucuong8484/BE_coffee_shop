"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = __importDefault(require("./app"));
const env_1 = require("./config/env");
const prisma_1 = require("./config/prisma");
async function bootstrap() {
    await prisma_1.prisma.$connect();
    console.log('Kết nối MySQL thành công.');
    app_1.default.listen(env_1.env.port, () => {
        console.log(`Server chạy tại http://localhost:${env_1.env.port} (Timezone: ${env_1.env.timezone})`);
    });
}
bootstrap().catch((err) => {
    console.error('Không thể khởi động server:', err);
    process.exit(1);
});
