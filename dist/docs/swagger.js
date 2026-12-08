"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.swaggerDocument = void 0;
exports.swaggerDocument = {
    openapi: '3.0.3',
    info: {
        title: 'Coffee Shop Backend API',
        version: '1.1.0',
        description: 'Tài liệu API đầy đủ của hệ thống đặt nước quán cà phê (Auth đa thiết bị, Quản lý User/Role, Menu, Voucher, Đặt hàng Transaction, Đối soát 3 bên & Đánh giá).',
    },
    servers: [
        {
            url: '/',
            description: 'Current Server (Local / Render Production)',
        },
    ],
    components: {
        securitySchemes: {
            BearerAuth: {
                type: 'http',
                scheme: 'bearer',
                bearerFormat: 'JWT',
            },
        },
    },
    tags: [
        { name: 'Auth & Users', description: 'Đăng ký, đăng nhập, hồ sơ, OTP & quản lý/phân quyền người dùng' },
        { name: 'Menu', description: 'Danh mục, đồ uống, size, topping & upload ảnh Cloudinary' },
        { name: 'Settings & Vouchers', description: 'Cấu hình quán, khu vực giao hàng & mã giảm giá' },
        { name: 'Orders', description: 'Đặt hàng, thanh toán, đối soát 3 bên & đơn đổi/bù' },
        { name: 'Reviews', description: 'Đánh giá sao & kiểm duyệt bình luận' },
    ],
    paths: {
        // ================= AUTH & USERS =================
        '/api/auth/register': {
            post: {
                tags: ['Auth & Users'],
                summary: 'Đăng ký tài khoản khách hàng mới',
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['email', 'password', 'fullName'],
                                properties: {
                                    email: { type: 'string', example: 'khachhang@example.com' },
                                    password: { type: 'string', example: 'MatKhau@123' },
                                    fullName: { type: 'string', example: 'Nguyễn Văn An' },
                                    phone: { type: 'string', example: '0901234567' },
                                },
                            },
                        },
                    },
                },
                responses: { 201: { description: 'Đăng ký thành công' } },
            },
        },
        '/api/auth/login': {
            post: {
                tags: ['Auth & Users'],
                summary: 'Đăng nhập lấy accessToken & refreshToken',
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['email', 'password'],
                                properties: {
                                    email: { type: 'string', example: 'admin@example.com' },
                                    password: { type: 'string', example: 'ChangeMeBeforeProd@2026' },
                                },
                            },
                        },
                    },
                },
                responses: { 200: { description: 'Đăng nhập thành công' } },
            },
        },
        '/api/auth/google': {
            post: {
                tags: ['Auth & Users'],
                summary: 'Đăng nhập bằng Google OAuth (idToken)',
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['idToken'],
                                properties: { idToken: { type: 'string' } },
                            },
                        },
                    },
                },
                responses: { 200: { description: 'Đăng nhập Google thành công' } },
            },
        },
        '/api/auth/refresh-token': {
            post: {
                tags: ['Auth & Users'],
                summary: 'Cấp lại cặp token mới từ refreshToken',
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['refreshToken'],
                                properties: { refreshToken: { type: 'string' } },
                            },
                        },
                    },
                },
                responses: { 200: { description: 'Làm mới token thành công' } },
            },
        },
        '/api/auth/logout': {
            post: {
                tags: ['Auth & Users'],
                summary: 'Đăng xuất thiết bị hiện tại (thu hồi refreshToken)',
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['refreshToken'],
                                properties: { refreshToken: { type: 'string' } },
                            },
                        },
                    },
                },
                responses: { 200: { description: 'Đăng xuất thành công' } },
            },
        },
        '/api/auth/logout-all': {
            post: {
                tags: ['Auth & Users'],
                summary: 'Đăng xuất khỏi toàn bộ thiết bị đang đăng nhập',
                security: [{ BearerAuth: [] }],
                responses: { 200: { description: 'Đã đăng xuất khỏi tất cả thiết bị' } },
            },
        },
        '/api/auth/me': {
            get: {
                tags: ['Auth & Users'],
                summary: 'Lấy thông tin tài khoản hiện tại',
                security: [{ BearerAuth: [] }],
                responses: { 200: { description: 'Thành công' } },
            },
            patch: {
                tags: ['Auth & Users'],
                summary: 'Cập nhật hồ sơ & địa chỉ nhận hàng mặc định',
                security: [{ BearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                properties: {
                                    fullName: { type: 'string', example: 'Nguyễn Văn Bình' },
                                    phone: { type: 'string', example: '0909888777' },
                                    defaultAddress: { type: 'string', example: '45 Trương Công Định, Vũng Tàu' },
                                    defaultDeliveryNote: { type: 'string', example: 'Gọi trước khi giao' },
                                    defaultZoneId: { type: 'string', nullable: true },
                                },
                            },
                        },
                    },
                },
                responses: { 200: { description: 'Cập nhật thành công' } },
            },
        },
        '/api/auth/change-password': {
            post: {
                tags: ['Auth & Users'],
                summary: 'Đổi mật khẩu khi đang đăng nhập (thu hồi các phiên cũ)',
                security: [{ BearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['oldPassword', 'newPassword'],
                                properties: {
                                    oldPassword: { type: 'string', example: 'MatKhau@123' },
                                    newPassword: { type: 'string', example: 'MatKhauMoi@2026' },
                                },
                            },
                        },
                    },
                },
                responses: { 200: { description: 'Đổi mật khẩu thành công' } },
            },
        },
        '/api/auth/forgot-password': {
            post: {
                tags: ['Auth & Users'],
                summary: 'Gửi mã OTP khôi phục mật khẩu qua email',
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['email'],
                                properties: { email: { type: 'string', example: 'khachhang@example.com' } },
                            },
                        },
                    },
                },
                responses: { 200: { description: 'Đã gửi OTP' } },
            },
        },
        '/api/auth/reset-password': {
            post: {
                tags: ['Auth & Users'],
                summary: 'Đặt lại mật khẩu bằng OTP',
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['email', 'otp', 'newPassword'],
                                properties: {
                                    email: { type: 'string' },
                                    otp: { type: 'string', example: '123456' },
                                    newPassword: { type: 'string', example: 'NewPass@2026' },
                                },
                            },
                        },
                    },
                },
                responses: { 200: { description: 'Đổi mật khẩu thành công' } },
            },
        },
        '/api/auth/admin/customers': {
            get: {
                tags: ['Auth & Users'],
                summary: '[Admin] Danh sách người dùng (lọc theo role, trạng thái khóa)',
                security: [{ BearerAuth: [] }],
                parameters: [
                    { name: 'role', in: 'query', schema: { type: 'string', enum: ['CUSTOMER', 'ADMIN', 'SUPER_ADMIN'] } },
                    { name: 'isBlocked', in: 'query', schema: { type: 'boolean' } },
                    { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
                    { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
                ],
                responses: { 200: { description: 'Thành công' } },
            },
        },
        '/api/auth/admin/users/{id}/block': {
            patch: {
                tags: ['Auth & Users'],
                summary: '[Admin] Khóa hoặc mở khóa tài khoản (tự thu hồi token khi khóa)',
                security: [{ BearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['isBlocked'],
                                properties: {
                                    isBlocked: { type: 'boolean', example: true },
                                    blockedReason: { type: 'string', example: 'Bom hàng nhiều lần' },
                                },
                            },
                        },
                    },
                },
                responses: { 200: { description: 'Cập nhật trạng thái khóa thành công' } },
            },
        },
        '/api/auth/admin/users/{id}/role': {
            patch: {
                tags: ['Auth & Users'],
                summary: '[SUPER_ADMIN] Nâng hoặc hạ quyền tài khoản (CUSTOMER <-> ADMIN)',
                security: [{ BearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['role'],
                                properties: {
                                    role: { type: 'string', enum: ['CUSTOMER', 'ADMIN'], example: 'ADMIN' },
                                },
                            },
                        },
                    },
                },
                responses: { 200: { description: 'Cập nhật quyền thành công' } },
            },
        },
        // ================= MENU =================
        '/api/menu/categories': {
            get: {
                tags: ['Menu'],
                summary: 'Danh sách danh mục đang hoạt động',
                responses: { 200: { description: 'Thành công' } },
            },
        },
        '/api/menu/admin/categories': {
            post: {
                tags: ['Menu'],
                summary: '[Admin] Tạo danh mục mới',
                security: [{ BearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['name'],
                                properties: {
                                    name: { type: 'string', example: 'Trà Trái Cây' },
                                    description: { type: 'string' },
                                    sortOrder: { type: 'integer', example: 3 },
                                },
                            },
                        },
                    },
                },
                responses: { 201: { description: 'Tạo danh mục thành công' } },
            },
        },
        '/api/menu/admin/categories/{id}': {
            patch: {
                tags: ['Menu'],
                summary: '[Admin] Cập nhật danh mục',
                security: [{ BearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
                requestBody: {
                    required: true,
                    content: { 'application/json': { schema: { type: 'object' } } },
                },
                responses: { 200: { description: 'Cập nhật thành công' } },
            },
            delete: {
                tags: ['Menu'],
                summary: '[Admin] Xóa / ẩn danh mục',
                security: [{ BearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
                responses: { 200: { description: 'Xóa thành công' } },
            },
        },
        '/api/menu/drinks': {
            get: {
                tags: ['Menu'],
                summary: 'Danh sách đồ uống (hỗ trợ tìm tiếng Việt & badges)',
                parameters: [
                    { name: 'categoryId', in: 'query', schema: { type: 'string' } },
                    { name: 'q', in: 'query', schema: { type: 'string', example: 'ca phe sua' } },
                    { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
                    { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
                ],
                responses: { 200: { description: 'Thành công' } },
            },
        },
        '/api/menu/drinks/{id}': {
            get: {
                tags: ['Menu'],
                summary: 'Chi tiết đồ uống theo ID',
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
                responses: { 200: { description: 'Thành công' } },
            },
        },
        '/api/menu/admin/drinks': {
            post: {
                tags: ['Menu'],
                summary: '[Admin] Tạo đồ uống mới kèm sizes & toppings',
                security: [{ BearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['categoryId', 'name', 'basePrice'],
                                properties: {
                                    categoryId: { type: 'string' },
                                    name: { type: 'string', example: 'Bạc xỉu đá' },
                                    description: { type: 'string' },
                                    basePrice: { type: 'number', example: 29000 },
                                    stockQuantity: { type: 'integer', nullable: true, example: 30 },
                                    isNewFlag: { type: 'boolean', example: true },
                                    bestSellerMode: { type: 'string', enum: ['AUTO', 'FORCE_ON', 'FORCE_OFF'], example: 'AUTO' },
                                    sizes: {
                                        type: 'array',
                                        items: {
                                            type: 'object',
                                            properties: {
                                                name: { type: 'string', example: 'M' },
                                                priceDelta: { type: 'number', example: 0 },
                                                isDefault: { type: 'boolean', example: true },
                                            },
                                        },
                                    },
                                    toppingIds: { type: 'array', items: { type: 'string' } },
                                },
                            },
                        },
                    },
                },
                responses: { 201: { description: 'Tạo món thành công' } },
            },
        },
        '/api/menu/admin/drinks/{id}': {
            patch: {
                tags: ['Menu'],
                summary: '[Admin] Chỉnh sửa thông tin đồ uống, giá, tồn kho, BestSellerMode & size/topping',
                security: [{ BearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                properties: {
                                    name: { type: 'string' },
                                    description: { type: 'string' },
                                    basePrice: { type: 'number' },
                                    stockQuantity: { type: 'integer', nullable: true },
                                    isAvailable: { type: 'boolean' },
                                    isNewFlag: { type: 'boolean' },
                                    bestSellerMode: { type: 'string', enum: ['AUTO', 'FORCE_ON', 'FORCE_OFF'] },
                                },
                            },
                        },
                    },
                },
                responses: { 200: { description: 'Cập nhật món thành công' } },
            },
            delete: {
                tags: ['Menu'],
                summary: '[Admin] Xóa mềm (soft delete) đồ uống',
                security: [{ BearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
                responses: { 200: { description: 'Xóa món thành công' } },
            },
        },
        '/api/menu/admin/drinks/{id}/image': {
            post: {
                tags: ['Menu'],
                summary: '[Admin] Upload ảnh đồ uống lên Cloudinary',
                security: [{ BearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
                requestBody: {
                    required: true,
                    content: {
                        'multipart/form-data': {
                            schema: {
                                type: 'object',
                                properties: {
                                    image: { type: 'string', format: 'binary' },
                                },
                            },
                        },
                    },
                },
                responses: { 200: { description: 'Upload ảnh thành công' } },
            },
        },
        '/api/menu/toppings': {
            get: {
                tags: ['Menu'],
                summary: 'Danh sách topping khả dụng',
                responses: { 200: { description: 'Thành công' } },
            },
        },
        '/api/menu/admin/toppings': {
            post: {
                tags: ['Menu'],
                summary: '[Admin] Tạo topping mới',
                security: [{ BearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['name', 'price'],
                                properties: {
                                    name: { type: 'string', example: 'Trân châu trắng' },
                                    price: { type: 'number', example: 7000 },
                                    stockQuantity: { type: 'integer', nullable: true },
                                },
                            },
                        },
                    },
                },
                responses: { 201: { description: 'Tạo topping thành công' } },
            },
        },
        '/api/menu/admin/toppings/{id}': {
            patch: {
                tags: ['Menu'],
                summary: '[Admin] Sửa thông tin topping',
                security: [{ BearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
                requestBody: {
                    required: true,
                    content: { 'application/json': { schema: { type: 'object' } } },
                },
                responses: { 200: { description: 'Cập nhật topping thành công' } },
            },
            delete: {
                tags: ['Menu'],
                summary: '[Admin] Xóa / ẩn topping',
                security: [{ BearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
                responses: { 200: { description: 'Xóa topping thành công' } },
            },
        },
        // ================= SETTINGS & VOUCHERS =================
        '/api/settings': {
            get: {
                tags: ['Settings & Vouchers'],
                summary: 'Lấy thông tin cấu hình cửa hàng (trạng thái nhận đơn, QR ngân hàng, Zalo)',
                responses: { 200: { description: 'Thành công' } },
            },
            patch: {
                tags: ['Settings & Vouchers'],
                summary: '[Admin] Cập nhật cấu hình cửa hàng',
                security: [{ BearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: { 'application/json': { schema: { type: 'object' } } },
                },
                responses: { 200: { description: 'Cập nhật thành công' } },
            },
        },
        '/api/settings/zones': {
            get: {
                tags: ['Settings & Vouchers'],
                summary: 'Danh sách khu vực giao hàng & phí ship',
                responses: { 200: { description: 'Thành công' } },
            },
        },
        '/api/settings/admin/zones': {
            post: {
                tags: ['Settings & Vouchers'],
                summary: '[Admin] Thêm khu vực giao hàng mới',
                security: [{ BearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['name', 'shippingFee'],
                                properties: {
                                    name: { type: 'string', example: 'Phường Thắng Tam' },
                                    shippingFee: { type: 'number', example: 15000 },
                                    etaMinutes: { type: 'integer', example: 25 },
                                },
                            },
                        },
                    },
                },
                responses: { 201: { description: 'Tạo khu vực thành công' } },
            },
        },
        '/api/settings/admin/zones/{id}': {
            patch: {
                tags: ['Settings & Vouchers'],
                summary: '[Admin] Cập nhật khu vực giao hàng',
                security: [{ BearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
                requestBody: {
                    required: true,
                    content: { 'application/json': { schema: { type: 'object' } } },
                },
                responses: { 200: { description: 'Cập nhật thành công' } },
            },
            delete: {
                tags: ['Settings & Vouchers'],
                summary: '[Admin] Xóa / vô hiệu hóa khu vực giao hàng',
                security: [{ BearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
                responses: { 200: { description: 'Xóa thành công' } },
            },
        },
        '/api/vouchers': {
            get: {
                tags: ['Settings & Vouchers'],
                summary: 'Danh sách mã giảm giá đang hiệu lực',
                responses: { 200: { description: 'Thành công' } },
            },
        },
        '/api/vouchers/preview': {
            post: {
                tags: ['Settings & Vouchers'],
                summary: 'Kiểm tra & tính trước số tiền giảm của voucher',
                security: [{ BearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['code', 'subtotalAmount'],
                                properties: {
                                    code: { type: 'string', example: 'CHAOBANMOI' },
                                    subtotalAmount: { type: 'number', example: 60000 },
                                },
                            },
                        },
                    },
                },
                responses: { 200: { description: 'Voucher hợp lệ' } },
            },
        },
        '/api/vouchers/admin': {
            post: {
                tags: ['Settings & Vouchers'],
                summary: '[Admin] Tạo mã giảm giá mới',
                security: [{ BearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['code', 'discountType', 'discountValue', 'startsAt', 'expiresAt'],
                                properties: {
                                    code: { type: 'string', example: 'CUOITUAN20' },
                                    description: { type: 'string', example: 'Giảm 20% tối đa 25k' },
                                    discountType: { type: 'string', enum: ['PERCENTAGE', 'FIXED_AMOUNT'], example: 'PERCENTAGE' },
                                    discountValue: { type: 'number', example: 20 },
                                    maxDiscountAmount: { type: 'number', example: 25000 },
                                    minOrderAmount: { type: 'number', example: 50000 },
                                    usageLimit: { type: 'integer', example: 100 },
                                    startsAt: { type: 'string', format: 'date-time' },
                                    expiresAt: { type: 'string', format: 'date-time' },
                                },
                            },
                        },
                    },
                },
                responses: { 201: { description: 'Tạo voucher thành công' } },
            },
        },
        '/api/vouchers/admin/{id}': {
            patch: {
                tags: ['Settings & Vouchers'],
                summary: '[Admin] Cập nhật mã giảm giá',
                security: [{ BearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
                requestBody: {
                    required: true,
                    content: { 'application/json': { schema: { type: 'object' } } },
                },
                responses: { 200: { description: 'Cập nhật thành công' } },
            },
            delete: {
                tags: ['Settings & Vouchers'],
                summary: '[Admin] Xóa / tắt hiệu lực mã giảm giá',
                security: [{ BearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
                responses: { 200: { description: 'Xóa thành công' } },
            },
        },
        // ================= ORDERS =================
        '/api/orders': {
            post: {
                tags: ['Orders'],
                summary: 'Khách hàng đặt đơn mới (Transaction trừ kho + áp voucher)',
                security: [{ BearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['deliveryZoneId', 'customerName', 'customerPhone', 'shippingAddress', 'items'],
                                properties: {
                                    deliveryZoneId: { type: 'string' },
                                    customerName: { type: 'string', example: 'Nguyễn Văn An' },
                                    customerPhone: { type: 'string', example: '0901234567' },
                                    shippingAddress: { type: 'string', example: '123 Lê Lợi, Phường 1' },
                                    deliveryNote: { type: 'string', example: 'Ít ngọt' },
                                    paymentMethod: { type: 'string', enum: ['COD', 'BANK_TRANSFER'], example: 'BANK_TRANSFER' },
                                    voucherCode: { type: 'string', example: 'CHAOBANMOI' },
                                    items: {
                                        type: 'array',
                                        items: {
                                            type: 'object',
                                            required: ['drinkId', 'quantity'],
                                            properties: {
                                                drinkId: { type: 'string' },
                                                sizeId: { type: 'string' },
                                                quantity: { type: 'integer', example: 2 },
                                                toppingIds: { type: 'array', items: { type: 'string' } },
                                            },
                                        },
                                    },
                                },
                            },
                        },
                    },
                },
                responses: { 201: { description: 'Tạo đơn thành công' } },
            },
        },
        '/api/orders/my': {
            get: {
                tags: ['Orders'],
                summary: 'Lịch sử đơn hàng của khách đang đăng nhập',
                security: [{ BearerAuth: [] }],
                responses: { 200: { description: 'Thành công' } },
            },
        },
        '/api/orders/{id}/submit-payment': {
            patch: {
                tags: ['Orders'],
                summary: 'Khách báo đã chuyển khoản (kèm mã giao dịch)',
                security: [{ BearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
                requestBody: {
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                properties: { transferReference: { type: 'string', example: 'VCB 123456' } },
                            },
                        },
                    },
                },
                responses: { 200: { description: 'Đã ghi nhận thông tin chuyển khoản' } },
            },
        },
        '/api/orders/{id}/cancel': {
            patch: {
                tags: ['Orders'],
                summary: 'Khách tự hủy đơn khi đang PENDING (tự động hoàn kho)',
                security: [{ BearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
                requestBody: {
                    content: {
                        'application/json': {
                            schema: { type: 'object', properties: { reason: { type: 'string' } } },
                        },
                    },
                },
                responses: { 200: { description: 'Hủy đơn thành công' } },
            },
        },
        '/api/orders/admin/all': {
            get: {
                tags: ['Orders'],
                summary: '[Admin] Danh sách tất cả đơn hàng & lọc trạng thái',
                security: [{ BearerAuth: [] }],
                parameters: [
                    {
                        name: 'status',
                        in: 'query',
                        schema: {
                            type: 'string',
                            enum: ['PENDING', 'CONFIRMED', 'PREPARING', 'DELIVERING', 'COMPLETED', 'CANCELLED', 'FAILED_DELIVERY'],
                        },
                    },
                    { name: 'q', in: 'query', schema: { type: 'string' } },
                ],
                responses: { 200: { description: 'Thành công' } },
            },
        },
        '/api/orders/admin/{id}/verify-payment': {
            patch: {
                tags: ['Orders'],
                summary: '[Admin] Duyệt nhận tiền chuyển khoản -> CONFIRMED',
                security: [{ BearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['approved'],
                                properties: {
                                    approved: { type: 'boolean', example: true },
                                    note: { type: 'string', example: 'Đã nhận đủ tiền qua VCB' },
                                },
                            },
                        },
                    },
                },
                responses: { 200: { description: 'Đã đối soát thanh toán' } },
            },
        },
        '/api/orders/admin/{id}/status': {
            patch: {
                tags: ['Orders'],
                summary: '[Admin] Cập nhật trạng thái giao hàng & hoàn tất đơn (cộng điểm + soldCount)',
                security: [{ BearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['status'],
                                properties: {
                                    status: {
                                        type: 'string',
                                        enum: ['CONFIRMED', 'PREPARING', 'DELIVERING', 'COMPLETED', 'CANCELLED', 'FAILED_DELIVERY'],
                                        example: 'COMPLETED',
                                    },
                                    shipperName: { type: 'string' },
                                    shipperPhone: { type: 'string' },
                                    collectCodPaid: { type: 'boolean' },
                                    note: { type: 'string' },
                                },
                            },
                        },
                    },
                },
                responses: { 200: { description: 'Cập nhật trạng thái thành công' } },
            },
        },
        '/api/orders/admin/{id}/replacement': {
            post: {
                tags: ['Orders'],
                summary: '[Admin] Tạo đơn đổi/bù 0đ gắn với đơn gốc',
                security: [{ BearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                properties: {
                                    replacementReason: { type: 'string', example: 'Giao thiếu 1 ly bạc xỉu' },
                                    items: {
                                        type: 'array',
                                        items: {
                                            type: 'object',
                                            properties: {
                                                drinkId: { type: 'string' },
                                                sizeName: { type: 'string', example: 'M' },
                                                quantity: { type: 'integer', example: 1 },
                                            },
                                        },
                                    },
                                },
                            },
                        },
                    },
                },
                responses: { 201: { description: 'Tạo đơn bù thành công' } },
            },
        },
        // ================= REVIEWS =================
        '/api/reviews/drink/{drinkId}': {
            get: {
                tags: ['Reviews'],
                summary: 'Xem danh sách đánh giá của 1 đồ uống',
                parameters: [{ name: 'drinkId', in: 'path', required: true, schema: { type: 'string' } }],
                responses: { 200: { description: 'Thành công' } },
            },
        },
        '/api/reviews': {
            post: {
                tags: ['Reviews'],
                summary: 'Khách đánh giá món sau khi đơn COMPLETED',
                security: [{ BearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['orderId', 'drinkId', 'rating'],
                                properties: {
                                    orderId: { type: 'string' },
                                    drinkId: { type: 'string' },
                                    rating: { type: 'integer', minimum: 1, maximum: 5, example: 5 },
                                    comment: { type: 'string', example: 'Cà phê đậm vị, giao nhanh!' },
                                },
                            },
                        },
                    },
                },
                responses: { 201: { description: 'Đánh giá thành công' } },
            },
        },
        '/api/reviews/admin': {
            get: {
                tags: ['Reviews'],
                summary: '[Admin] Xem toàn bộ đánh giá trên hệ thống',
                security: [{ BearerAuth: [] }],
                responses: { 200: { description: 'Thành công' } },
            },
        },
        '/api/reviews/admin/{id}/visibility': {
            patch: {
                tags: ['Reviews'],
                summary: '[Admin] Ẩn hoặc hiện đánh giá vi phạm',
                security: [{ BearerAuth: [] }],
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['isVisible'],
                                properties: { isVisible: { type: 'boolean', example: false } },
                            },
                        },
                    },
                },
                responses: { 200: { description: 'Cập nhật hiển thị đánh giá thành công' } },
            },
        },
    },
};
