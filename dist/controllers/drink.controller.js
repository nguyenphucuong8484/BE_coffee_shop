"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DrinkController = void 0;
const drink_service_1 = require("../services/drink.service");
const drinkService = new drink_service_1.DrinkService();
class DrinkController {
    // --- PUBLIC ---
    async getCategories(_req, res) {
        const data = await drinkService.listCategories(false);
        res.json({ success: true, data });
    }
    async getDrinks(req, res) {
        const data = await drinkService.listDrinks({
            categoryId: req.query.categoryId ? String(req.query.categoryId) : undefined,
            q: req.query.q ? String(req.query.q) : undefined,
            page: Number(req.query.page || 1),
            limit: Number(req.query.limit || 20),
        }, false);
        res.json({ success: true, data });
    }
    async getDrinkById(req, res) {
        const data = await drinkService.getDrinkDetail(String(req.params.id));
        res.json({ success: true, data });
    }
    async getToppings(_req, res) {
        const data = await drinkService.listToppings(false);
        res.json({ success: true, data });
    }
    // --- ADMIN ---
    async adminGetCategories(_req, res) {
        const data = await drinkService.listCategories(true);
        res.json({ success: true, data });
    }
    async createCategory(req, res) {
        const data = await drinkService.createCategory(req.body);
        res.status(201).json({ success: true, data });
    }
    async updateCategory(req, res) {
        const data = await drinkService.updateCategory(String(req.params.id), req.body);
        res.json({ success: true, data });
    }
    async adminGetDrinks(req, res) {
        const data = await drinkService.listDrinks({
            categoryId: req.query.categoryId ? String(req.query.categoryId) : undefined,
            q: req.query.q ? String(req.query.q) : undefined,
            page: Number(req.query.page || 1),
            limit: Number(req.query.limit || 20),
        }, true);
        res.json({ success: true, data });
    }
    async createDrink(req, res) {
        const data = await drinkService.createDrink(req.body);
        res.status(201).json({ success: true, data });
    }
    async updateDrink(req, res) {
        const data = await drinkService.updateDrink(String(req.params.id), req.body);
        res.json({ success: true, data });
    }
    async uploadDrinkImage(req, res) {
        const data = await drinkService.uploadImage(String(req.params.id), req.file);
        res.json({ success: true, data });
    }
    async deleteDrink(req, res) {
        await drinkService.deleteDrink(String(req.params.id));
        res.json({ success: true, message: 'Đã xóa món khỏi thực đơn' });
    }
    async adminGetToppings(_req, res) {
        const data = await drinkService.listToppings(true);
        res.json({ success: true, data });
    }
    async createTopping(req, res) {
        const data = await drinkService.createTopping(req.body);
        res.status(201).json({ success: true, data });
    }
    async updateTopping(req, res) {
        const data = await drinkService.updateTopping(String(req.params.id), req.body);
        res.json({ success: true, data });
    }
}
exports.DrinkController = DrinkController;
