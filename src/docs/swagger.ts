export const swaggerDocument = {
  openapi: '3.0.3',
  info: {
    title: 'Coffee Shop Backend API',
    version: '1.0.0',
    description:
      'Tài liệu API hệ thống đặt nước quán cà phê (Auth đa thiết bị, Menu, Voucher, Đặt hàng Transaction & Đối soát 3 bên).',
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
    { name: 'Auth', description: 'Đăng ký, đăng nhập, Google OAuth, Refresh Token & OTP' },
    { name: 'Menu', description: 'Danh mục, đồ uống, size, topping & upload ảnh Cloudinary' },
    { name: 'Settings & Vouchers', description: 'Cấu hình quán, khu vực giao hàng & mã giảm giá' },
    { name: 'Orders', description: 'Đặt hàng, thanh toán, đối soát 3 bên & đơn đổi/bù' },
    { name: 'Reviews', description: 'Đánh giá sao & bình luận đồ uống' },
  ],
  paths: {
    // ================= AUTH =================
    '/api/auth/register': {
      post: {
        tags: ['Auth'],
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
        tags: ['Auth'],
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
    '/api/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Lấy thông tin tài khoản hiện tại',
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: 'Thành công' } },
      },
    },
    '/api/auth/refresh': {
      post: {
        tags: ['Auth'],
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
    '/api/auth/forgot-password': {
      post: {
        tags: ['Auth'],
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
        tags: ['Auth'],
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

    // ================= MENU =================
    '/api/menu/categories': {
      get: {
        tags: ['Menu'],
        summary: 'Danh sách danh mục đang hoạt động',
        responses: { 200: { description: 'Thành công' } },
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
    '/api/menu/toppings': {
      get: {
        tags: ['Menu'],
        summary: 'Danh sách topping khả dụng',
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

    // ================= SETTINGS & VOUCHERS =================
    '/api/settings': {
      get: {
        tags: ['Settings & Vouchers'],
        summary: 'Lấy thông tin cấu hình cửa hàng (giờ mở, QR ngân hàng, Zalo)',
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
  },
};