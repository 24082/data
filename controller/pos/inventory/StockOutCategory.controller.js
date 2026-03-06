const { Op } = require('sequelize');
const { StockOutCategory } = require('../../../models').StockOutCategory; // Sequelize model

const handleError = (res, err, status = 500) => {
  console.error(err);
  return res.status(status).json({ ok: false, error: err.message || String(err) });
};

// CREATE
exports.createStockOutCategory = async (req, res) => {
  try {
    const { name } = req?.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ ok: false, error: 'Category name is required' });
    }

    const existing = await StockOutCategory.findOne({
      where: { name: name.trim(), isDeleted: false }
    });

    if (existing) {
      return res.status(409).json({ ok: false, error: 'Name already exists' });
    }

    const category = await StockOutCategory.create({
      name: name.trim(),
      isDeleted: false
    });

    return res.status(201).json({ ok: true, data: category });
  } catch (error) {
    return handleError(res, error);
  }
};

// LIST
exports.listStockOutCategory = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page || '1', 10));
    const limit = Math.min(200, Math.max(1, parseInt(req.query.limit || '25', 10)));
    const offset = (page - 1) * limit;

    const q = (req.query.q || '').trim();

    const where = { isDeleted: false };
    if (q) {
      where.name = { [Op.iLike]: `%${q}%` }; // case-insensitive search
    }

    const sortParam = req?.query?.sort || 'name:asc';
    const [sortField, sortDir] = sortParam.split(':');
    const order = [[sortField || 'name', sortDir === 'desc' ? 'DESC' : 'ASC']];

    const { rows: items, count: total } = await StockOutCategory.findAndCountAll({
      where,
      order,
      offset,
      limit
    });

    return res.json({
      ok: true,
      data: items,
      meta: { page, limit, total, pages: Math.ceil(total / limit) }
    });
  } catch (error) {
    return handleError(res, error);
  }
};

// UPDATE
exports.updateStockOutCategory = async (req, res) => {
  try {
    const id = req.params.id;
    const { name } = req.body;

    if (!id || isNaN(id)) {
      return res.status(400).json({ ok: false, error: 'Invalid category id' });
    }

    if (!name || !name.trim()) {
      return res.status(400).json({ ok: false, error: 'Category name is required' });
    }

    const category = await StockOutCategory.findOne({
      where: { id, isDeleted: false }
    });

    if (!category) {
      return res.status(404).json({ ok: false, error: 'Category not found' });
    }

    const existing = await StockOutCategory.findOne({
      where: {
        id: { [Op.ne]: id },
        name: name.trim(),
        isDeleted: false
      }
    });

    if (existing) {
      return res.status(409).json({ ok: false, error: 'Name already exists' });
    }

    category.name = name.trim();
    category.updatedAt = new Date();
    await category.save();

    return res.json({ ok: true, data: category });
  } catch (error) {
    return handleError(res, error);
  }
};

// DELETE (soft delete)
exports.deleteStockOutCategory = async (req, res) => {
  try {
    const id = req.params.id;

    if (!id || isNaN(id)) {
      return res.status(400).json({ ok: false, error: 'Invalid category id' });
    }

    const category = await StockOutCategory.findByPk(id);
    if (!category || category.isDeleted) {
      return res.status(404).json({ ok: false, error: 'Category not found' });
    }

    category.isDeleted = true;
    category.deletedAt = new Date();

    await category.save();

    return res.json({ ok: true, data: category });
  } catch (error) {
    return handleError(res, error);
  }
};
