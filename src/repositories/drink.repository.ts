import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';

export class DrinkRepository {
  // --- CATEGORY ---
  listCategories(includeInactive = false) {
    return prisma.category.findMany({
      where: includeInactive ? {} : { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
  }

  findCategoryById(id: string) {
    return prisma.category.findUnique({ where: { id } });
  }

  createCategory(data: Prisma.CategoryCreateInput) {
    return prisma.category.create({ data });
  }

  updateCategory(id: string, data: Prisma.CategoryUpdateInput) {
    return prisma.category.update({ where: { id }, data });
  }

  // --- DRINK ---
  findDrinkById(id: string) {
    return prisma.drink.findFirst({
      where: { id, isDeleted: false },
      include: {
        category: true,
        sizes: { where: { isActive: true }, orderBy: { sortOrder: 'asc' } },
        drinkToppings: {
          include: { topping: true },
        },
      },
    });
  }

  async listDrinks(params: {
    categoryId?: string;
    searchNormalized?: string;
    onlyAvailable?: boolean;
    skip: number;
    take: number;
  }) {
    const where: Prisma.DrinkWhereInput = {
      isDeleted: false,
      ...(params.onlyAvailable ? { isAvailable: true, category: { isActive: true } } : {}),
      ...(params.categoryId ? { categoryId: params.categoryId } : {}),
      ...(params.searchNormalized
        ? {
            searchText: {
              contains: params.searchNormalized,
            },
          }
        : {}),
    };

    return prisma.$transaction([
      prisma.drink.findMany({
        where,
        skip: params.skip,
        take: params.take,
        orderBy: [{ soldCount: 'desc' }, { createdAt: 'desc' }],
        include: {
          category: { select: { id: true, name: true, slug: true } },
          sizes: { where: { isActive: true }, orderBy: { sortOrder: 'asc' } },
          drinkToppings: {
            include: { topping: true },
          },
        },
      }),
      prisma.drink.count({ where }),
    ]);
  }

  async getTodaySoldMap(startOfTodayUTC: Date, drinkIds: string[]) {
    const result: Record<string, number> = {};
    if (drinkIds.length === 0) return result;

    const rows = await prisma.orderItem.groupBy({
      by: ['drinkId'],
      where: {
        drinkId: { in: drinkIds },
        order: {
          orderType: 'NORMAL',
          status: { in: ['CONFIRMED', 'PREPARING', 'DELIVERING', 'COMPLETED'] },
          createdAt: { gte: startOfTodayUTC },
        },
      },
      _sum: { quantity: true },
    });

    for (const row of rows) {
      if (row.drinkId) {
        result[row.drinkId] = row._sum.quantity || 0;
      }
    }
    return result;
  }

  createDrink(data: Prisma.DrinkCreateInput) {
    return prisma.drink.create({
      data,
      include: {
        category: true,
        sizes: { orderBy: { sortOrder: 'asc' } },
        drinkToppings: { include: { topping: true } },
      },
    });
  }

  updateDrink(id: string, data: Prisma.DrinkUpdateInput) {
    return prisma.drink.update({
      where: { id },
      data,
      include: {
        category: true,
        sizes: { where: { isActive: true }, orderBy: { sortOrder: 'asc' } },
        drinkToppings: { include: { topping: true } },
      },
    });
  }

  // --- TOPPING ---
  listToppings(includeUnavailable = false) {
    return prisma.topping.findMany({
      where: includeUnavailable ? {} : { isAvailable: true },
      orderBy: { name: 'asc' },
    });
  }

  createTopping(data: Prisma.ToppingCreateInput) {
    return prisma.topping.create({ data });
  }

  updateTopping(id: string, data: Prisma.ToppingUpdateInput) {
    return prisma.topping.update({ where: { id }, data });
  }
}