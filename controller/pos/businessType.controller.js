const BusinessType = require("../../models").businessType;
const { Op } = require("sequelize");

/*🟢 Create business type
exports.createBusiness = async (req, res) => {
  try {
    const {
      name,
      description
    } = req.body;

    console.log(req.user);
    if (!name)
      return res.status(400).json({ success: false, message: "Name is required" });

    const existing = await BusinessType.findOne({ where: { name,isDeleted:false } });   //company_id:req.user.company_id
    if (existing)
      return res
        .status(400)
        .json({ success: false, message: "Business name already exists" });

    const price = await BusinessType.create({
      name,
      description,
      createdBy:req.user?.id,
      //company_id:req.user?.company_id
    });

    return res.status(201).json({ success: true, data: price });
  } catch (error) {
    console.error("Create Business Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};
*/

exports.createBusiness = async (req, res) => {
  try {
    const { name, description,priceId } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        message: "Name is required",
      });
    }
    const existingBusiness=await BusinessType.findOne({
      where:{
        name: { [Op.iLike]: name },
        isDeleted:false
      }
    })
    if(existingBusiness){
      return res.status(400).json({meessage:'Business already created'});
    }
    const business = await BusinessType.create({
      name,
      description,
      createdBy: req.user?.id || 1,
      priceId
    });

    return res.status(201).json({
      success: true,
      data: business,
    });
  } catch (error) {
    console.error("Create Business Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Get all businesses (with optional pagination & filters)
exports.getAllBusinesses = async (req, res) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit) : null;
    const offset = req.query.offset ? parseInt(req.query.offset) : null;
    const where = { isDeleted: false };

    // 🔹 Company filter
    // if (req.user?.companyId) {
    //   where.companyId = req.user.companyId;
    // }
    const totalCount = await BusinessType.count({ where });

    const queryOptions = {
      where,
      order: [["name", "ASC"]],
    };


    //pagination
    if (limit !== null && offset !== null) {
      queryOptions.limit = limit;
      queryOptions.offset = offset;
    }

    const businesses = await BusinessType.findAll(queryOptions);
    return res.status(200).json({ success: true, data: businesses, totalCount });
  } catch (error) {
    console.error("Get All Businesses Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Get Location by ID
exports.getBusinessById = async (req, res) => {
  try {
    const business = await BusinessType.findOne({
      where: { id: req.params.id ,isDeleted:false},
    });
    if (!business)
      return res.status(404).json({ success: false, message: "Business not found" });

    res.status(200).json({ success: true, data:business});
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Update Business
exports.updateBusiness = async (req, res) => {
  try {
    const {
      name,
      description,

    } = req.body;

    const business=await BusinessType.findByPk(req.params.id);
    if (!business)
      return res.status(404).json({ success: false, message: "Business not found" });

    const existing = await BusinessType.findOne({
      where: {
        name,
        id: { [Op.ne]: req.params.id }
      },
    });
    if (existing)
      return res
        .status(400)
        .json({ success: false, message: "Business name already exists" });

    await business.update({
      name,
      description,
      isDeleted
    });

    res.status(200).json({ success: true, data:business });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Delete business (Soft Delete)
exports.deleteBusiness= async (req, res) => {
  try {
    const business= await BusinessType.findByPk(req.params.id);
    if (!business)
      return res.status(404).json({ success: false, message: "Business not found" });

    await business.update({ isDeleted: true });
    res.status(200).json({ success: true, message: "Business Type deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

