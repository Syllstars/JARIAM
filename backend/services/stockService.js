const StockItem = require('../models/stockItem');

// Champs modifiables d'un article en stock (évite le mass-assignment de l'id, etc.)
const STOCK_FIELDS = ['name', 'description', 'quantity', 'unit', 'pricePerUnit', 'supplier', 'status', 'purchaseDate'];
const pickStockFields = (src = {}) =>
    Object.fromEntries(STOCK_FIELDS.filter((f) => src[f] !== undefined).map((f) => [f, src[f]]));

/**
 * Récupérer tous les articles en stock
 */
const getAllStockItems = async () => {
    return await StockItem.findAll();
};

/**
 * Ajouter un nouvel article en stock
 */
const addStockItem = async (data) => {
    return await StockItem.create(pickStockFields(data));
};

/**
 * Mettre à jour un article en stock
 */
const updateStockItem = async (id, data) => {
    const stockItem = await StockItem.findByPk(id);
    if (!stockItem) {
        return null;
    }

    await stockItem.update(pickStockFields(data));
    return stockItem;
};

/**
 * Supprimer un article du stock
 */
const deleteStockItem = async (id) => {
    const stockItem = await StockItem.findByPk(id);
    if (!stockItem) {
        return null;
    }

    await stockItem.destroy();
    return stockItem;
};

/**
 * Récupérer un article en stock par ID
 */
const getStockItemById = async (id) => {
    return await StockItem.findByPk(id);
};

module.exports = {
    getAllStockItems,
    addStockItem,
    updateStockItem,
    deleteStockItem,
    getStockItemById
};
