const Location = require("../../models").Location;
const { Op } = require("sequelize");

// 🟢 Create Location
exports.createLocation = async (req, res) => {
  try {
    const {
      name,
      description,
      isDefault,
      setDefault,
      address,
      city,
      state,
      zipCode,
      contactNumber,
      email,
      gstNumber,
      printType,
      thermalIp,
      connectionType,
      ipAddress,
    } = req.body;

    const createdBy = req.user?.id || req.body.createdBy;

    if (!name)
      return res.status(400).json({ success: false, message: "Name is required" });

    const existing = await Location.findOne({ where: { name, isDeleted: false } });
    if (existing)
      return res
        .status(400)
        .json({ success: false, message: "Location name already exists" });

    if (setDefault) {
      const existingDefault = await Location.findOne({
        where: { setDefault: true, isDeleted: false },
      });
      if (existingDefault)
        return res
          .status(400)
          .json({ success: false, message: "Another location is already set as default" });
    }

    const location = await Location.create({
      name,
      description,
      isDefault,
      setDefault,
      address,
      city,
      state,
      zipCode,
      contactNumber,
      email,
      gstNumber,
      printType,
      connectionType,
      ipAddress,
      thermalIp,
      createdBy,
    });

    return res.status(201).json({ success: true, data: location });
  } catch (error) {
    console.error("Create Location Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Get all locations (with optional pagination & filters)
exports.getAllLocations = async (req, res) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit) : null;
    const offset = req.query.offset ? parseInt(req.query.offset) : null;
    const where = { isDeleted: false };

    if (req.query.isDefault === "true") where.isDefault = true;
    else if (req.query.isDefault === "false") where.isDefault = false;

    const totalCount = await Location.count({ where });

    const queryOptions = {
      where,
      order: [["sortOrder", "ASC"]],
    };

    if (limit !== null && offset !== null) {
      queryOptions.limit = limit;
      queryOptions.offset = offset;
    }

    const locations = await Location.findAll(queryOptions);
    return res.status(200).json({ success: true, data: locations, totalCount });
  } catch (error) {
    console.error("Get All Locations Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Get Location by ID
exports.getLocationById = async (req, res) => {
  try {
    const location = await Location.findOne({
      where: { id: req.params.id, isDeleted: false },
    });
    if (!location)
      return res.status(404).json({ success: false, message: "Location not found" });

    res.status(200).json({ success: true, data: location });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Update Location
exports.updateLocation = async (req, res) => {
  try {
    const {
      name,
      description,
      isDefault,
      setDefault,
      address,
      city,
      state,
      zipCode,
      contactNumber,
      email,
      gstNumber,
      printType,
      thermalIp,
      connectionType,
      ipAddress,
    } = req.body;

    const location = await Location.findByPk(req.params.id);
    if (!location)
      return res.status(404).json({ success: false, message: "Location not found" });

    const existing = await Location.findOne({
      where: {
        name,
        id: { [Op.ne]: req.params.id },
        isDeleted: false,
      },
    });
    if (existing)
      return res
        .status(400)
        .json({ success: false, message: "Location name already exists" });

    if (setDefault) {
      const existingDefault = await Location.findOne({
        where: { setDefault: true, id: { [Op.ne]: req.params.id }, isDeleted: false },
      });
      if (existingDefault)
        return res
          .status(400)
          .json({ success: false, message: "Another Location is already set as default" });
    }

    await location.update({
      name,
      description,
      isDefault,
      setDefault,
      address,
      city,
      state,
      zipCode,
      contactNumber,
      email,
      gstNumber,
      printType,
      connectionType,
      ipAddress,
      thermalIp,
    });

    res.status(200).json({ success: true, data: location });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Delete Location (Soft Delete)
exports.deleteLocation = async (req, res) => {
  try {
    const location = await Location.findByPk(req.params.id);
    if (!location)
      return res.status(404).json({ success: false, message: "Location not found" });

    await location.update({ isDeleted: true });
    res.status(200).json({ success: true, message: "Location deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Update Sort Order
exports.updateSortOrder = async (req, res) => {
  try {
    const { sortOrder } = req.body;

    if (!sortOrder || !Array.isArray(sortOrder)) {
      return res.status(400).json({
        success: false,
        message: "sortOrder must be an array of objects with id and sortOrder",
      });
    }

    const updatePromises = sortOrder.map((item) =>
      Location.update(
        { sortOrder: item.sortOrder },
        { where: { id: item.id, isDeleted: false } }
      )
    );

    await Promise.all(updatePromises);
    res.status(200).json({
      success: true,
      message: "Location sort order updated successfully",
    });
  } catch (error) {
    console.error("Error updating sort order:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};
