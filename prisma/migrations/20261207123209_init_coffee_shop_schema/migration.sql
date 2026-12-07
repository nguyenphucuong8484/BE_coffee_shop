-- CreateTable
CREATE TABLE `users` (
    `id` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `passwordHash` VARCHAR(255) NULL,
    `googleId` VARCHAR(191) NULL,
    `fullName` VARCHAR(120) NOT NULL,
    `phone` VARCHAR(20) NULL,
    `role` ENUM('CUSTOMER', 'ADMIN', 'SUPER_ADMIN') NOT NULL DEFAULT 'CUSTOMER',
    `isBlocked` BOOLEAN NOT NULL DEFAULT false,
    `blockedReason` VARCHAR(255) NULL,
    `blockedAt` DATETIME(3) NULL,
    `defaultAddress` VARCHAR(255) NULL,
    `defaultDeliveryNote` VARCHAR(255) NULL,
    `defaultZoneId` VARCHAR(36) NULL,
    `loyaltyPoints` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `users_email_key`(`email`),
    UNIQUE INDEX `users_googleId_key`(`googleId`),
    INDEX `users_role_isBlocked_idx`(`role`, `isBlocked`),
    INDEX `users_phone_idx`(`phone`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `refresh_tokens` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(36) NOT NULL,
    `tokenHash` VARCHAR(255) NOT NULL,
    `deviceInfo` VARCHAR(255) NULL,
    `ipAddress` VARCHAR(45) NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `revokedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `refresh_tokens_tokenHash_key`(`tokenHash`),
    INDEX `refresh_tokens_userId_revokedAt_expiresAt_idx`(`userId`, `revokedAt`, `expiresAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `password_reset_otps` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(36) NOT NULL,
    `otpHash` VARCHAR(255) NOT NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `attemptCount` INTEGER NOT NULL DEFAULT 0,
    `maxAttempts` INTEGER NOT NULL DEFAULT 5,
    `lastSentAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `usedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `password_reset_otps_userId_createdAt_idx`(`userId`, `createdAt`),
    INDEX `password_reset_otps_expiresAt_idx`(`expiresAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `categories` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `slug` VARCHAR(120) NOT NULL,
    `description` VARCHAR(255) NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `categories_name_key`(`name`),
    UNIQUE INDEX `categories_slug_key`(`slug`),
    INDEX `categories_isActive_sortOrder_idx`(`isActive`, `sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `drinks` (
    `id` VARCHAR(191) NOT NULL,
    `categoryId` VARCHAR(36) NOT NULL,
    `name` VARCHAR(150) NOT NULL,
    `slug` VARCHAR(180) NOT NULL,
    `searchText` VARCHAR(500) NOT NULL,
    `description` TEXT NULL,
    `imageUrl` VARCHAR(500) NULL,
    `imagePublicId` VARCHAR(255) NULL,
    `basePrice` DECIMAL(12, 2) NOT NULL,
    `stockQuantity` INTEGER NULL,
    `lowStockThreshold` INTEGER NULL,
    `isAvailable` BOOLEAN NOT NULL DEFAULT true,
    `soldCount` INTEGER NOT NULL DEFAULT 0,
    `bestSellerMode` ENUM('AUTO', 'FORCE_ON', 'FORCE_OFF') NOT NULL DEFAULT 'AUTO',
    `isNewFlag` BOOLEAN NOT NULL DEFAULT false,
    `newFromDate` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `averageRating` DECIMAL(3, 2) NOT NULL DEFAULT 0.00,
    `reviewCount` INTEGER NOT NULL DEFAULT 0,
    `isDeleted` BOOLEAN NOT NULL DEFAULT false,
    `deletedAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `drinks_slug_key`(`slug`),
    INDEX `drinks_categoryId_isAvailable_isDeleted_idx`(`categoryId`, `isAvailable`, `isDeleted`),
    INDEX `drinks_isAvailable_isDeleted_soldCount_idx`(`isAvailable`, `isDeleted`, `soldCount`),
    INDEX `drinks_bestSellerMode_isAvailable_idx`(`bestSellerMode`, `isAvailable`),
    INDEX `drinks_searchText_idx`(`searchText`(255)),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `drink_sizes` (
    `id` VARCHAR(191) NOT NULL,
    `drinkId` VARCHAR(36) NOT NULL,
    `name` VARCHAR(50) NOT NULL,
    `priceDelta` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    `isDefault` BOOLEAN NOT NULL DEFAULT false,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,

    INDEX `drink_sizes_drinkId_isActive_idx`(`drinkId`, `isActive`),
    UNIQUE INDEX `drink_sizes_drinkId_name_key`(`drinkId`, `name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `toppings` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `searchText` VARCHAR(200) NOT NULL,
    `price` DECIMAL(12, 2) NOT NULL,
    `stockQuantity` INTEGER NULL,
    `isAvailable` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `toppings_name_key`(`name`),
    INDEX `toppings_isAvailable_idx`(`isAvailable`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `drink_toppings` (
    `drinkId` VARCHAR(36) NOT NULL,
    `toppingId` VARCHAR(36) NOT NULL,

    INDEX `drink_toppings_toppingId_idx`(`toppingId`),
    PRIMARY KEY (`drinkId`, `toppingId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `vouchers` (
    `id` VARCHAR(191) NOT NULL,
    `code` VARCHAR(50) NOT NULL,
    `description` VARCHAR(255) NULL,
    `discountType` ENUM('PERCENTAGE', 'FIXED_AMOUNT') NOT NULL,
    `discountValue` DECIMAL(12, 2) NOT NULL,
    `maxDiscountAmount` DECIMAL(12, 2) NULL,
    `minOrderAmount` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    `startsAt` DATETIME(3) NOT NULL,
    `expiresAt` DATETIME(3) NOT NULL,
    `usageLimit` INTEGER NULL,
    `usedCount` INTEGER NOT NULL DEFAULT 0,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `vouchers_code_key`(`code`),
    INDEX `vouchers_isActive_startsAt_expiresAt_idx`(`isActive`, `startsAt`, `expiresAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `delivery_zones` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `shippingFee` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    `etaMinutes` INTEGER NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `delivery_zones_name_key`(`name`),
    INDEX `delivery_zones_isActive_sortOrder_idx`(`isActive`, `sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `orders` (
    `id` VARCHAR(191) NOT NULL,
    `orderCode` VARCHAR(32) NOT NULL,
    `customerId` VARCHAR(36) NOT NULL,
    `orderType` ENUM('NORMAL', 'REPLACEMENT') NOT NULL DEFAULT 'NORMAL',
    `parentOrderId` VARCHAR(36) NULL,
    `customerNameSnapshot` VARCHAR(120) NOT NULL,
    `customerPhoneSnapshot` VARCHAR(20) NOT NULL,
    `shippingAddressSnapshot` VARCHAR(255) NOT NULL,
    `deliveryNoteSnapshot` VARCHAR(255) NULL,
    `deliveryZoneId` VARCHAR(36) NULL,
    `deliveryZoneNameSnapshot` VARCHAR(120) NOT NULL,
    `shippingFeeSnapshot` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    `voucherId` VARCHAR(36) NULL,
    `voucherCodeSnapshot` VARCHAR(50) NULL,
    `discountAmount` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    `subtotalAmount` DECIMAL(12, 2) NOT NULL,
    `totalAmount` DECIMAL(12, 2) NOT NULL,
    `paymentMethod` ENUM('COD', 'BANK_TRANSFER') NOT NULL,
    `paymentStatus` ENUM('UNPAID', 'PAID', 'REFUNDED') NOT NULL DEFAULT 'UNPAID',
    `paymentConfirmedAt` DATETIME(3) NULL,
    `paymentConfirmedById` VARCHAR(36) NULL,
    `shipperName` VARCHAR(120) NULL,
    `shipperPhone` VARCHAR(20) NULL,
    `deliveryNoteByB` VARCHAR(255) NULL,
    `remittedToShopAt` DATETIME(3) NULL,
    `status` ENUM('PENDING', 'CONFIRMED', 'PREPARING', 'DELIVERING', 'COMPLETED', 'CANCELLED', 'FAILED_DELIVERY') NOT NULL DEFAULT 'PENDING',
    `cancelReason` VARCHAR(500) NULL,
    `cancelledAt` DATETIME(3) NULL,
    `expiresAt` DATETIME(3) NULL,
    `pointsGrantedAt` DATETIME(3) NULL,
    `soldCountedAt` DATETIME(3) NULL,
    `stockDeductedAt` DATETIME(3) NULL,
    `stockRestoredAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `orders_orderCode_key`(`orderCode`),
    INDEX `orders_customerId_status_createdAt_idx`(`customerId`, `status`, `createdAt`),
    INDEX `orders_status_expiresAt_idx`(`status`, `expiresAt`),
    INDEX `orders_paymentMethod_paymentStatus_status_idx`(`paymentMethod`, `paymentStatus`, `status`),
    INDEX `orders_orderType_parentOrderId_idx`(`orderType`, `parentOrderId`),
    INDEX `orders_createdAt_idx`(`createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `order_items` (
    `id` VARCHAR(191) NOT NULL,
    `orderId` VARCHAR(36) NOT NULL,
    `drinkId` VARCHAR(36) NULL,
    `drinkSizeId` VARCHAR(36) NULL,
    `drinkNameSnapshot` VARCHAR(150) NOT NULL,
    `drinkImageUrlSnapshot` VARCHAR(500) NULL,
    `sizeNameSnapshot` VARCHAR(50) NULL,
    `unitPriceSnapshot` DECIMAL(12, 2) NOT NULL,
    `quantity` INTEGER NOT NULL,
    `lineTotal` DECIMAL(12, 2) NOT NULL,

    INDEX `order_items_orderId_idx`(`orderId`),
    INDEX `order_items_drinkId_idx`(`drinkId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `order_item_toppings` (
    `id` VARCHAR(191) NOT NULL,
    `orderItemId` VARCHAR(36) NOT NULL,
    `toppingId` VARCHAR(36) NULL,
    `toppingNameSnapshot` VARCHAR(100) NOT NULL,
    `toppingPriceSnapshot` DECIMAL(12, 2) NOT NULL,
    `quantity` INTEGER NOT NULL DEFAULT 1,

    INDEX `order_item_toppings_orderItemId_idx`(`orderItemId`),
    INDEX `order_item_toppings_toppingId_idx`(`toppingId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `point_transactions` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(36) NOT NULL,
    `orderId` VARCHAR(36) NULL,
    `type` ENUM('EARN_ORDER', 'ADJUSTMENT') NOT NULL,
    `pointsDelta` INTEGER NOT NULL,
    `note` VARCHAR(255) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `point_transactions_orderId_key`(`orderId`),
    INDEX `point_transactions_userId_createdAt_idx`(`userId`, `createdAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `reviews` (
    `id` VARCHAR(191) NOT NULL,
    `userId` VARCHAR(36) NOT NULL,
    `drinkId` VARCHAR(36) NULL,
    `rating` INTEGER NOT NULL,
    `comment` TEXT NULL,
    `isVisible` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `reviews_drinkId_isVisible_createdAt_idx`(`drinkId`, `isVisible`, `createdAt`),
    UNIQUE INDEX `reviews_userId_drinkId_key`(`userId`, `drinkId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `shop_settings` (
    `id` INTEGER NOT NULL DEFAULT 1,
    `shopName` VARCHAR(150) NOT NULL,
    `phone` VARCHAR(20) NULL,
    `address` VARCHAR(255) NULL,
    `isAcceptingOrders` BOOLEAN NOT NULL DEFAULT true,
    `closedMessage` VARCHAR(255) NULL,
    `zaloEnabled` BOOLEAN NOT NULL DEFAULT false,
    `zaloContactUrl` VARCHAR(500) NULL,
    `zaloNote` VARCHAR(255) NULL,
    `bankName` VARCHAR(120) NULL,
    `bankAccountNumber` VARCHAR(60) NULL,
    `bankAccountHolder` VARCHAR(120) NULL,
    `bankQrImageUrl` VARCHAR(500) NULL,
    `bankTransferNote` VARCHAR(255) NULL,
    `defaultLowStockThreshold` INTEGER NOT NULL DEFAULT 10,
    `bestSellerDailyTarget` INTEGER NOT NULL DEFAULT 20,
    `newDrinkDays` INTEGER NOT NULL DEFAULT 14,
    `maxPendingOrdersPerCustomer` INTEGER NOT NULL DEFAULT 3,
    `pendingOrderExpireMinutes` INTEGER NOT NULL DEFAULT 30,
    `pointsPerOrder` INTEGER NOT NULL DEFAULT 10,
    `pointsEarnEnabled` BOOLEAN NOT NULL DEFAULT true,
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `users` ADD CONSTRAINT `users_defaultZoneId_fkey` FOREIGN KEY (`defaultZoneId`) REFERENCES `delivery_zones`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `refresh_tokens` ADD CONSTRAINT `refresh_tokens_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `password_reset_otps` ADD CONSTRAINT `password_reset_otps_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `drinks` ADD CONSTRAINT `drinks_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `categories`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `drink_sizes` ADD CONSTRAINT `drink_sizes_drinkId_fkey` FOREIGN KEY (`drinkId`) REFERENCES `drinks`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `drink_toppings` ADD CONSTRAINT `drink_toppings_drinkId_fkey` FOREIGN KEY (`drinkId`) REFERENCES `drinks`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `drink_toppings` ADD CONSTRAINT `drink_toppings_toppingId_fkey` FOREIGN KEY (`toppingId`) REFERENCES `toppings`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `orders` ADD CONSTRAINT `orders_customerId_fkey` FOREIGN KEY (`customerId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `orders` ADD CONSTRAINT `orders_parentOrderId_fkey` FOREIGN KEY (`parentOrderId`) REFERENCES `orders`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `orders` ADD CONSTRAINT `orders_deliveryZoneId_fkey` FOREIGN KEY (`deliveryZoneId`) REFERENCES `delivery_zones`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `orders` ADD CONSTRAINT `orders_voucherId_fkey` FOREIGN KEY (`voucherId`) REFERENCES `vouchers`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `orders` ADD CONSTRAINT `orders_paymentConfirmedById_fkey` FOREIGN KEY (`paymentConfirmedById`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `order_items` ADD CONSTRAINT `order_items_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `orders`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `order_items` ADD CONSTRAINT `order_items_drinkId_fkey` FOREIGN KEY (`drinkId`) REFERENCES `drinks`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `order_items` ADD CONSTRAINT `order_items_drinkSizeId_fkey` FOREIGN KEY (`drinkSizeId`) REFERENCES `drink_sizes`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `order_item_toppings` ADD CONSTRAINT `order_item_toppings_orderItemId_fkey` FOREIGN KEY (`orderItemId`) REFERENCES `order_items`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `order_item_toppings` ADD CONSTRAINT `order_item_toppings_toppingId_fkey` FOREIGN KEY (`toppingId`) REFERENCES `toppings`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `point_transactions` ADD CONSTRAINT `point_transactions_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `point_transactions` ADD CONSTRAINT `point_transactions_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `orders`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `reviews` ADD CONSTRAINT `reviews_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `reviews` ADD CONSTRAINT `reviews_drinkId_fkey` FOREIGN KEY (`drinkId`) REFERENCES `drinks`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
