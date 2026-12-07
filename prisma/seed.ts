import bcrypt from 'bcrypt';
import dotenv from 'dotenv';
import { PrismaClient, UserRole, BestSellerMode, DiscountType } from '@prisma/client';
import { normalizeVietnameseSearch, slugifyVietnamese } from '../src/utils/vietnamese';

dotenv.config();
const prisma = new PrismaClient();

async function main() {
  // 1. Khởi tạo ShopSetting đơn bản ghi (id = 1)
  await prisma.shopSetting.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      shopName: 'Cà Phê Phố Nhỏ',
      isAcceptingOrders: true,
      zaloEnabled: false,
      defaultLowStockThreshold: 10,
      bestSellerDailyTarget: 20,
      newDrinkDays: 14,
      maxPendingOrdersPerCustomer: 3,
      pendingOrderExpireMinutes: 30,
      pointsPerOrder: 10,
      pointsEarnEnabled: true,
    },
  });

  // 2. Tạo SUPER_ADMIN từ biến môi trường (nếu đã khai báo)
  const adminEmail = process.env.SEED_ADMIN_EMAIL;
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (adminEmail && adminPassword) {
    const passwordHash = await bcrypt.hash(adminPassword, 10);
    await prisma.user.upsert({
      where: { email: adminEmail },
      update: {},
      create: {
        email: adminEmail,
        passwordHash,
        fullName: 'Quản trị viên hệ thống',
        role: UserRole.SUPER_ADMIN,
      },
    });
  }

  // 3. Khu vực giao hàng mẫu trong tỉnh (phí ship mặc định 0)
  const zones = [
    { name: 'Khu vực Trung tâm', shippingFee: 0, etaMinutes: 20, sortOrder: 1 },
    { name: 'Khu vực Phường 1 - Phường 4', shippingFee: 0, etaMinutes: 25, sortOrder: 2 },
    { name: 'Khu vực Ngoại ô / Tuyến xa', shippingFee: 10000, etaMinutes: 40, sortOrder: 3 },
  ];
  for (const z of zones) {
    await prisma.deliveryZone.upsert({
      where: { name: z.name },
      update: {},
      create: z,
    });
  }

  // 4. Danh mục & Món mẫu
  const catCoffee = await prisma.category.upsert({
    where: { slug: 'ca-phe-truyen-thong' },
    update: {},
    create: {
      name: 'Cà phê truyền thống',
      slug: 'ca-phe-truyen-thong',
      sortOrder: 1,
    },
  });

  const catMilkTea = await prisma.category.upsert({
    where: { slug: 'tra-sua-tra-trai-cay' },
    update: {},
    create: {
      name: 'Trà sữa & Trà trái cây',
      slug: 'tra-sua-tra-trai-cay',
      sortOrder: 2,
    },
  });

  const drinks = [
    {
      categoryId: catCoffee.id,
      name: 'Cà phê sữa đá',
      basePrice: 25000,
      stockQuantity: null,
      bestSellerMode: BestSellerMode.AUTO,
      isNewFlag: false,
      sizes: [
        { name: 'M', priceDelta: 0, isDefault: true, sortOrder: 1 },
        { name: 'L', priceDelta: 5000, isDefault: false, sortOrder: 2 },
      ],
    },
    {
      categoryId: catMilkTea.id,
      name: 'Trà đào cam sả',
      basePrice: 35000,
      stockQuantity: 50,
      bestSellerMode: BestSellerMode.FORCE_ON,
      isNewFlag: true,
      sizes: [
        { name: 'M', priceDelta: 0, isDefault: true, sortOrder: 1 },
        { name: 'L', priceDelta: 6000, isDefault: false, sortOrder: 2 },
      ],
    },
  ];

  for (const d of drinks) {
    const slug = slugifyVietnamese(d.name);
    await prisma.drink.upsert({
      where: { slug },
      update: {},
      create: {
        categoryId: d.categoryId,
        name: d.name,
        slug,
        searchText: normalizeVietnameseSearch(d.name),
        basePrice: d.basePrice,
        stockQuantity: d.stockQuantity,
        bestSellerMode: d.bestSellerMode,
        isNewFlag: d.isNewFlag,
        sizes: { create: d.sizes },
      },
    });
  }

  // 5. Topping mẫu
  for (const t of [
    { name: 'Trân châu đường đen', price: 7000 },
    { name: 'Thạch đào', price: 8000 },
  ]) {
    await prisma.topping.upsert({
      where: { name: t.name },
      update: {},
      create: {
        name: t.name,
        searchText: normalizeVietnameseSearch(t.name),
        price: t.price,
      },
    });
  }

  // 6. Mã giảm giá mẫu
  const now = new Date();
  const nextMonth = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  await prisma.voucher.upsert({
    where: { code: 'CHAOBANMOI' },
    update: {},
    create: {
      code: 'CHAOBANMOI',
      description: 'Giảm 10.000đ cho đơn từ 50.000đ',
      discountType: DiscountType.FIXED_AMOUNT,
      discountValue: 10000,
      minOrderAmount: 50000,
      startsAt: now,
      expiresAt: nextMonth,
      usageLimit: 100,
      isActive: true,
    },
  });

  console.log('Seed dữ liệu mẫu hoàn tất.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });