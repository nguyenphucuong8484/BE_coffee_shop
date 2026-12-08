"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizeVietnameseSearch = normalizeVietnameseSearch;
exports.slugifyVietnamese = slugifyVietnamese;
function normalizeVietnameseSearch(input) {
    return input
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D')
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}
function slugifyVietnamese(input) {
    return normalizeVietnameseSearch(input).replace(/\s+/g, '-');
}
