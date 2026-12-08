"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DrinkRepository = void 0;
const prisma_1 = require("../config/prisma");
class DrinkRepository {
    // --- CATEGORY ---
    listCategories(includeInactive = false) {
        return prisma_1.prisma.category.findMany({
            where: includeInactive ? {} : { isActive: true },
            orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        });
    }
    findCategoryById(id) {
        return prisma_1.prisma.category.findUnique({ where: { id } });
    }
    createCategory(data) {
        return prisma_1.prisma.category.create({ data });
    }
    updateCategory(id, data) {
        return prisma_1.prisma.category.update({ where: { id }, data });
    }
    // --- DRINK ---
    findDrinkById(id) {
        return prisma_1.prisma.drink.findFirst({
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
    async listDrinks(params) {
        const where = {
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
        return prisma_1.prisma.$transaction([
            prisma_1.prisma.drink.findMany({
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
            prisma_1.prisma.drink.count({ where }),
        ]);
    }
    async getTodaySoldMap(startOfTodayUTC, drinkIds) {
        const result = {};
        if (drinkIds.length === 0)
            return result;
        const rows = await prisma_1.prisma.orderItem.groupBy({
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
    createDrink(data) {
        return prisma_1.prisma.drink.create({
            data,
            include: {
                category: true,
                sizes: { orderBy: { sortOrder: 'asc' } },
                drinkToppings: { include: { topping: true } },
            },
        });
    }
    updateDrink(id, data) {
        return prisma_1.prisma.drink.update({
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
        return prisma_1.prisma.topping.findMany({
            where: includeUnavailable ? {} : { isAvailable: true },
            orderBy: { name: 'asc' },
        });
    }
    createTopping(data) {
        return prisma_1.prisma.topping.create({ data });
    }
    updateTopping(id, data) {
        return prisma_1.prisma.topping.update({ where: { id }, data });
    }
}
exports.DrinkRepository = DrinkRepository;
