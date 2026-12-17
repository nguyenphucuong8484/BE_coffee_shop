import { BestSellerMode, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { deleteCloudinaryImage, uploadDrinkImage } from '../config/cloudinary';
import { DrinkRepository } from '../repositories/drink.repository';
import { AppError } from '../utils/app-error';
import { getStartOfTodayVNInUTC, isNewDrinkByDays } from '../utils/timezone';
import { normalizeVietnameseSearch, slugifyVietnamese } from '../utils/vietnamese';

export class DrinkService {
  private drinkRepo = new DrinkRepository();

  private async getShopMenuConfig() {
    const setting = await prisma.shopSetting.findUnique({ where: { id: 1 } });
    return {
      defaultLowStockThreshold: setting?.defaultLowStockThreshold ?? 10,
      bestSellerDailyTarget: setting?.bestSellerDailyTarget ?? 20,
      newDrinkDays: setting?.newDrinkDays ?? 14,
    };
  }

  private computeDrinkBadges(
    drink: {
      bestSellerMode: BestSellerMode;
      isNewFlag: boolean;
      newFromDate: Date;
      stockQuantity: number | null;
      lowStockThreshold: number | null;
    },
    todaySold: number,
    config: { defaultLowStockThreshold: number; bestSellerDailyTarget: number; newDrinkDays: number }
  ) {
    let isBestSeller = false;
    if (drink.bestSellerMode === BestSellerMode.FORCE_ON) {
      isBestSeller = true;
    } else if (drink.bestSellerMode === BestSellerMode.FORCE_OFF) {
      isBestSeller = false;
    } else {
      isBestSeller = todaySold >= config.bestSellerDailyTarget;
    }

    const isNew = drink.isNewFlag && isNewDrinkByDays(drink.newFromDate, config.newDrinkDays);

    const threshold = drink.lowStockThreshold ?? config.defaultLowStockThreshold;
    const isLowStock = drink.stockQuantity !== null && drink.stockQuantity <= threshold;
    const isOutOfStock = drink.stockQuantity !== null && drink.stockQuantity <= 0;

    return {
      todaySold,
      isBestSeller,
      isNew,
      isLowStock,
      isOutOfStock,
    };
  }

  // ================= CATEGORY =================
  listCategories(isAdmin = false) {
    return this.drinkRepo.listCategories(isAdmin);
  }

  async createCategory(input: { name: string; description?: string; sortOrder?: number; isActive?: boolean }) {
    const name = input.name?.trim();
    if (!name) throw new AppError('Tên danh mục là bắt buộc', 400);

    const slug = slugifyVietnamese(name);
    const existing = await prisma.category.findUnique({ where: { slug } });

    if (existing) {
      // Nếu danh mục từng bị ẩn (soft delete) thì bật lại luôn thay vì báo lỗi trùng
      if (!existing.isActive) {
        return this.drinkRepo.updateCategory(existing.id, {
          name,
          description: input.description?.trim() || null,
          sortOrder: Number(input.sortOrder ?? existing.sortOrder),
          isActive: true,
        });
      }
      throw new AppError('Danh mục đã tồn tại', 409);
    }

    return this.drinkRepo.createCategory({
      name,
      slug,
      description: input.description?.trim() || null,
      sortOrder: Number(input.sortOrder ?? 0),
      isActive: input.isActive ?? true,
    });
  }

  async updateCategory(
    id: string,
    input: { name?: string; description?: string; sortOrder?: number; isActive?: boolean }
  ) {
    const existing = await this.drinkRepo.findCategoryById(id);
    if (!existing) throw new AppError('Không tìm thấy danh mục', 404);

    const name = input.name?.trim();
    return this.drinkRepo.updateCategory(id, {
      ...(name ? { name, slug: slugifyVietnamese(name) } : {}),
      ...(input.description !== undefined ? { description: input.description.trim() || null } : {}),
      ...(input.sortOrder !== undefined ? { sortOrder: Number(input.sortOrder) } : {}),
      ...(input.isActive !== undefined ? { isActive: Boolean(input.isActive) } : {}),
    });
  }

  async deleteCategory(id: string) {
    const existing = await this.drinkRepo.findCategoryById(id);
    if (!existing) throw new AppError('Không tìm thấy danh mục', 404);

    // Đếm tất cả món gắn với danh mục này (kể cả món đã soft delete) để tránh lỗi khóa ngoại
    const drinkCount = await prisma.drink.count({
      where: { categoryId: id },
    });

    if (drinkCount > 0) {
      // Nếu còn món thì soft delete (ẩn danh mục) để tránh lỗi khóa ngoại
      await this.drinkRepo.updateCategory(id, { isActive: false });
      return { deleted: false, message: 'Danh mục đang có món nên đã được chuyển sang trạng thái ẩn' };
    }

    // Nếu danh mục trống hoàn toàn thì xóa cứng khỏi DB
    await prisma.category.delete({ where: { id } });
    return { deleted: true, message: 'Đã xóa vĩnh viễn danh mục' };
  }

  // ================= DRINK =================
  async listDrinks(
    query: { categoryId?: string; q?: string; page?: number; limit?: number },
    isAdmin = false
  ) {
    const page = Math.max(1, Number(query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(query.limit || 20)));
    const searchNormalized = query.q ? normalizeVietnameseSearch(query.q) : undefined;

    const [drinks, total] = await this.drinkRepo.listDrinks({
      categoryId: query.categoryId,
      searchNormalized: searchNormalized || undefined,
      onlyAvailable: !isAdmin,
      skip: (page - 1) * limit,
      take: limit,
    });

    const config = await this.getShopMenuConfig();
    const startOfTodayUTC = getStartOfTodayVNInUTC();
    const todaySoldMap = await this.drinkRepo.getTodaySoldMap(
      startOfTodayUTC,
      drinks.map((d) => d.id)
    );

    const items = drinks.map((d) => ({
      ...d,
      toppings: d.drinkToppings.map((dt) => dt.topping).filter((t) => isAdmin || t.isAvailable),
      drinkToppings: undefined,
      badges: this.computeDrinkBadges(d, todaySoldMap[d.id] || 0, config),
    }));

    return { items, total, page, limit };
  }

  async getDrinkDetail(id: string) {
    const drink = await this.drinkRepo.findDrinkById(id);
    if (!drink) throw new AppError('Không tìm thấy món', 404);

    const config = await this.getShopMenuConfig();
    const todaySoldMap = await this.drinkRepo.getTodaySoldMap(getStartOfTodayVNInUTC(), [drink.id]);

    return {
      ...drink,
      toppings: drink.drinkToppings.map((dt) => dt.topping).filter((t) => t.isAvailable),
      drinkToppings: undefined,
      badges: this.computeDrinkBadges(drink, todaySoldMap[drink.id] || 0, config),
    };
  }

  async createDrink(input: {
    categoryId: string;
    name: string;
    description?: string;
    basePrice: number;
    stockQuantity?: number | null;
    lowStockThreshold?: number | null;
    isAvailable?: boolean;
    bestSellerMode?: BestSellerMode;
    isNewFlag?: boolean;
    sizes?: Array<{ name: string; priceDelta?: number; isDefault?: boolean; sortOrder?: number }>;
    toppingIds?: string[];
  }) {
    const name = input.name?.trim();
    if (!name || !input.categoryId || input.basePrice === undefined || Number(input.basePrice) < 0) {
      throw new AppError('Danh mục, tên món và giá cơ bản (>= 0) là bắt buộc', 400);
    }

    const category = await this.drinkRepo.findCategoryById(input.categoryId);
    if (!category) throw new AppError('Danh mục không tồn tại', 404);

    if (input.toppingIds && input.toppingIds.length > 0) {
      const uniqueToppingIds = Array.from(new Set(input.toppingIds));
      const foundToppings = await prisma.topping.findMany({
        where: { id: { in: uniqueToppingIds } },
        select: { id: true },
      });
      if (foundToppings.length !== uniqueToppingIds.length) {
        throw new AppError('Một hoặc nhiều toppingId không tồn tại trong hệ thống', 400);
      }
      input.toppingIds = uniqueToppingIds;
    }

    if (input.stockQuantity !== undefined && input.stockQuantity !== null && Number(input.stockQuantity) < 0) {
      throw new AppError('Số lượng tồn kho không được âm', 400);
    }

    const baseSlug = slugifyVietnamese(name);
    const slugExists = await prisma.drink.findUnique({ where: { slug: baseSlug } });
    const slug = slugExists ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const sizesToCreate =
      input.sizes && input.sizes.length > 0
        ? input.sizes.map((s, idx) => ({
            name: s.name.trim(),
            priceDelta: Number(s.priceDelta ?? 0),
            isDefault: Boolean(s.isDefault ?? idx === 0),
            sortOrder: Number(s.sortOrder ?? idx + 1),
          }))
        : [{ name: 'M', priceDelta: 0, isDefault: true, sortOrder: 1 }];

    const drink = await this.drinkRepo.createDrink({
      category: { connect: { id: input.categoryId } },
      name,
      slug,
      searchText: normalizeVietnameseSearch(`${name} ${category.name} ${input.description || ''}`),
      description: input.description?.trim() || null,
      basePrice: Number(input.basePrice),
      stockQuantity:
        input.stockQuantity === undefined || input.stockQuantity === null ? null : Number(input.stockQuantity),
      lowStockThreshold:
        input.lowStockThreshold === undefined || input.lowStockThreshold === null
          ? null
          : Number(input.lowStockThreshold),
      isAvailable: input.isAvailable ?? true,
      bestSellerMode: input.bestSellerMode ?? BestSellerMode.AUTO,
      isNewFlag: Boolean(input.isNewFlag),
      newFromDate: new Date(),
      sizes: { create: sizesToCreate },
      ...(input.toppingIds && input.toppingIds.length > 0
        ? {
            drinkToppings: {
              create: input.toppingIds.map((toppingId) => ({ toppingId })),
            },
          }
        : {}),
    });

    return drink;
  }

  async updateDrink(
    id: string,
    input: {
      categoryId?: string;
      name?: string;
      description?: string;
      basePrice?: number;
      stockQuantity?: number | null;
      lowStockThreshold?: number | null;
      isAvailable?: boolean;
      bestSellerMode?: BestSellerMode;
      isNewFlag?: boolean;
      resetNewDate?: boolean;
      sizes?: Array<{ name: string; priceDelta?: number; isDefault?: boolean; sortOrder?: number }>;
      toppingIds?: string[];
    }
  ) {
    const existing = await this.drinkRepo.findDrinkById(id);
    if (!existing) throw new AppError('Không tìm thấy món', 404);

    if (input.stockQuantity !== undefined && input.stockQuantity !== null && Number(input.stockQuantity) < 0) {
      throw new AppError('Số lượng tồn kho không được âm', 400);
    }

    const newName = input.name?.trim() || existing.name;
    const newDesc = input.description !== undefined ? input.description.trim() : existing.description || '';
    const categoryId = input.categoryId || existing.categoryId;
    const category = await this.drinkRepo.findCategoryById(categoryId);
    if (!category) throw new AppError('Danh mục không tồn tại', 404);

    const data: Prisma.DrinkUpdateInput = {
      ...(input.categoryId ? { category: { connect: { id: input.categoryId } } } : {}),
      ...(input.name ? { name: newName } : {}),
      ...(input.description !== undefined ? { description: newDesc || null } : {}),
      searchText: normalizeVietnameseSearch(`${newName} ${category.name} ${newDesc}`),
      ...(input.basePrice !== undefined ? { basePrice: Number(input.basePrice) } : {}),
      ...(input.stockQuantity !== undefined
        ? { stockQuantity: input.stockQuantity === null ? null : Number(input.stockQuantity) }
        : {}),
      ...(input.lowStockThreshold !== undefined
        ? { lowStockThreshold: input.lowStockThreshold === null ? null : Number(input.lowStockThreshold) }
        : {}),
      ...(input.isAvailable !== undefined ? { isAvailable: Boolean(input.isAvailable) } : {}),
      ...(input.bestSellerMode !== undefined ? { bestSellerMode: input.bestSellerMode } : {}),
      ...(input.isNewFlag !== undefined ? { isNewFlag: Boolean(input.isNewFlag) } : {}),
      ...(input.resetNewDate ? { newFromDate: new Date() } : {}),
    };

    return prisma.$transaction(async (tx) => {
      if (input.sizes) {
        await tx.drinkSize.updateMany({
          where: { drinkId: id },
          data: { isActive: false },
        });
        for (let i = 0; i < input.sizes.length; i++) {
          const s = input.sizes[i];
          await tx.drinkSize.upsert({
            where: { drinkId_name: { drinkId: id, name: s.name.trim() } },
            update: {
              priceDelta: Number(s.priceDelta ?? 0),
              isDefault: Boolean(s.isDefault ?? i === 0),
              sortOrder: Number(s.sortOrder ?? i + 1),
              isActive: true,
            },
            create: {
              drinkId: id,
              name: s.name.trim(),
              priceDelta: Number(s.priceDelta ?? 0),
              isDefault: Boolean(s.isDefault ?? i === 0),
              sortOrder: Number(s.sortOrder ?? i + 1),
              isActive: true,
            },
          });
        }
      }

      if (input.toppingIds) {
        await tx.drinkTopping.deleteMany({ where: { drinkId: id } });
        if (input.toppingIds.length > 0) {
          await tx.drinkTopping.createMany({
            data: input.toppingIds.map((toppingId) => ({ drinkId: id, toppingId })),
          });
        }
      }

      return tx.drink.update({
        where: { id },
        data,
        include: {
          category: true,
          sizes: { where: { isActive: true }, orderBy: { sortOrder: 'asc' } },
          drinkToppings: { include: { topping: true } },
        },
      });
    });
  }

  async uploadImage(drinkId: string, file?: Express.Multer.File) {
    if (!file) throw new AppError('Vui lòng chọn file ảnh (field: image)', 400);

    const existing = await this.drinkRepo.findDrinkById(drinkId);
    if (!existing) throw new AppError('Không tìm thấy món', 404);

    const uploaded = await uploadDrinkImage(file.buffer);
    const updated = await this.drinkRepo.updateDrink(drinkId, {
      imageUrl: uploaded.url,
      imagePublicId: uploaded.publicId,
    });

    // Xóa ảnh cũ trên Cloudinary sau khi DB đã cập nhật thành công
    if (existing.imagePublicId) {
      await deleteCloudinaryImage(existing.imagePublicId);
    }

    return updated;
  }

  // Soft delete món: giữ nguyên snapshot món trong OrderItem cũ & không gãy khóa ngoại Review
  async deleteDrink(id: string) {
    const existing = await this.drinkRepo.findDrinkById(id);
    if (!existing) throw new AppError('Không tìm thấy món', 404);

    await this.drinkRepo.updateDrink(id, {
      isDeleted: true,
      isAvailable: false,
      deletedAt: new Date(),
    });

    if (existing.imagePublicId) {
      await deleteCloudinaryImage(existing.imagePublicId);
    }
  }

  // ================= TOPPING =================
  listToppings(isAdmin = false) {
    return this.drinkRepo.listToppings(isAdmin);
  }

  createTopping(input: { name: string; price: number; stockQuantity?: number | null; isAvailable?: boolean }) {
    const name = input.name?.trim();
    if (!name || input.price === undefined || Number(input.price) < 0) {
      throw new AppError('Tên topping và giá (>= 0) là bắt buộc', 400);
    }
    return this.drinkRepo.createTopping({
      name,
      searchText: normalizeVietnameseSearch(name),
      price: Number(input.price),
      stockQuantity:
        input.stockQuantity === undefined || input.stockQuantity === null ? null : Number(input.stockQuantity),
      isAvailable: input.isAvailable ?? true,
    });
  }

  updateTopping(
    id: string,
    input: { name?: string; price?: number; stockQuantity?: number | null; isAvailable?: boolean }
  ) {
    const name = input.name?.trim();
    return this.drinkRepo.updateTopping(id, {
      ...(name ? { name, searchText: normalizeVietnameseSearch(name) } : {}),
      ...(input.price !== undefined ? { price: Number(input.price) } : {}),
      ...(input.stockQuantity !== undefined
        ? { stockQuantity: input.stockQuantity === null ? null : Number(input.stockQuantity) }
        : {}),
      ...(input.isAvailable !== undefined ? { isAvailable: Boolean(input.isAvailable) } : {}),
    });
  }
}