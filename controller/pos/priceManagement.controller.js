const PriceManagement = require("../../models").priceManagement;
const BusinessType=require('../../models').businessType;
const { Op } = require("sequelize");


//🟢create price
exports.createPrice = async (req, res) => {
  try {
    const { name, description,businessId} = req.body;

    // VALIDATION
    if (!name) {
      return res.status(400).json({
        success: false,
        message: "Name is required",
      });
    }
    // CHECK DUPLICATE
    const existingPrice = await PriceManagement.findOne({
      where: { name: { [Op.iLike]: name }, isDeleted: false },
    });

    if (existingPrice) {
      return res.status(400).json({
        success: false,
        message: "Price name already exists",
      });
    }

    // CREATE PRICE
    const price = await PriceManagement.create({
      name,
      description,
      createdBy: req.user?.id || 1,
    });

    return res.status(201).json({
      success: true,
      data: price,
    });
  } catch (error) {
    console.error("Create Price Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};


// 🟢 Get all prices
// exports.getAllPrices = async (req, res) => {
//   try {
//     const limit = req.query.limit ? parseInt(req.query.limit) : null;
//     const offset = req.query.offset ? parseInt(req.query.offset) : null;
//     const where = { isDeleted: false };
//     if (req.user?.companyId) {
//        where.companyId = req.user.companyId;
//     }
//     if (req.query.search) {
//       where.name = { [Op.iLike]: `%${req.query.search}%` };
//     }

//     const totalCount = await PriceManagement.count({ where });

//     const queryOptions = {
//       where,
//       order: [["name", "DESC"]], // safer than sortOrder (if not present)
//     };

//     if (limit !== null && offset !== null) {
//       queryOptions.limit = limit;
//       queryOptions.offset = offset;
//     }

//     const prices = await PriceManagement.findAll(queryOptions);

//     return res.status(200).json({
//       success: true,
//       data: prices,
//       totalCount,
//     });
//   } catch (error) {
//     console.error("Get All Prices Error:", error);
//     res.status(500).json({ success: false, message: error.message });
//   }
// };


exports.getAllPrices = async (req, res) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit) : null;
    const offset = req.query.offset ? parseInt(req.query.offset) : null;

    const where = { isDeleted: false };

    // 🔹 Company filter
    // if (req.user?.companyId) {
    //   where.companyId = req.user.companyId;
    // }

    // 🔹 Search filter
    if (req.query.search) {
      where.name = { [Op.iLike]: `%${req.query.search}%` };
    }

    const totalCount = await PriceManagement.count({ where });

    const queryOptions = {
      where,
      order: [["name", "DESC"]],
      include: [
        {
          model: BusinessType,
          as: "business",
          attributes: ["id"],
        },
      ],
    };

    //  Pagination
    if (limit !== null && offset !== null) {
      queryOptions.limit = limit;
      queryOptions.offset = offset;
    }

    const prices = await PriceManagement.findAll(queryOptions);

    //  Format response (optional but recommended)
    const formatted = prices.map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description,
      businessId: p.businessId,
      businessName: p.business ? p.business.name : null,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    }));

    return res.status(200).json({
      success: true,
      data: formatted,
      totalCount,
    });
  } catch (error) {
    console.error("Get All Prices Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};



// 🟢 Get price by ID

exports.getPriceById = async (req, res) => {
  try {
    const price = await PriceManagement.findOne({
      where: { id: req.params.id, isDeleted: false },
    });

    if (!price)
      return res.status(404).json({
        success: false,
        message: "Price not found",
      });

    res.status(200).json({ success: true, data: price });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 get all prices by businessId
exports.getPricesByBusiness = async (req, res) => {
  try {
    const { businessId } = req.params;

    if (!businessId) {
      return res.status(400).json({
        success: false,
        message: "businessId is required",
      });
    }

    //check business exists
    const business = await BusinessType.findByPk(businessId);

    if (!business || business.isDeleted) {
      return res.status(404).json({
        success: false,
        message: "Business not found",
      });
    }

    //get all prices under this business
    const prices = await PriceManagement.findAll({
      where: {
       // id:business.priceId,
       businessId,
        isDeleted: false,
      }
    });

    return res.status(200).json({
      success: true,
      businessId,
      data: prices,
      totalCount:prices.length
    });

  } catch (error) {
    console.error("Get Prices Error:", error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};



// 🟢 Update price
exports.updatePrice = async (req, res) => {
  try {
    const { name, description } = req.body;

    const price = await PriceManagement.findByPk(req.params.id);

    if (!price || price.isDeleted)
      return res.status(404).json({
        success: false,
        message: "Price not found",
      });

    // Only check duplicate if name is provided
    if (name) {
      const existing = await PriceManagement.findOne({
        where: {
          name,
          id: { [Op.ne]: req.params.id },
          isDeleted: false,
        },
      });

      if (existing)
        return res.status(400).json({
          success: false,
          message: "Price name already exists",
        });
    }

    await price.update({
      name: name || price.name,
      description: description || price.description,
      updatedAt: new Date(),
    });

    res.status(200).json({ success: true, data: price });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Delete price (Soft Delete)
exports.deletePrice = async (req, res) => {
  try {
    const price = await PriceManagement.findByPk(req.params.id);

    if (!price || price.isDeleted)
      return res.status(404).json({
        success: false,
        message: "Price not found",
      });

    await price.update({ isDeleted: true });

    res.status(200).json({
      success: true,
      message: "Price deleted successfully",
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};