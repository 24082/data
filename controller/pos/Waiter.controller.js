const Waiter=require("../../models").Waiter;
const Users=require('../../models').users;
const Location=require('../../models').Location;
const Order=require('../../models').Order;
const {Op}  = require("sequelize");
const bcrypt = require("bcryptjs");

// 🟢 Create Waiter
exports.createWaiter = async (req, res) => {
  try {
    const { name, email, password, isAvailable, isSupplier, locationId } = req.body;
    const createdBy = req.user?.id;

    if (!locationId)
      return res.status(400).json({ success: false, message: "locationId is required" });

    const existingWaiter = await Waiter.findOne({
      where: { name, locationId, isDeleted: false },
    });
    if (existingWaiter)
      return res.status(400).json({ success: false, message: "Waiter name already exists" });

    let user = null;
    if (isSupplier === true) {
      if (!email || !password)
        return res.status(400).json({ success: false, message: "Email and password are required" });

      const existingUser = await Users.findOne({ where: { email } });
      if (existingUser)
        return res.status(400).json({ success: false, message: "Email already exists" });

      const hashedPassword = await bcrypt.hash(password, 10);
      user = await Users.create({
        name,
        email,
        password: hashedPassword,
        locationId,
        active: isAvailable,
        isWaiter: true,
      });
    }

    const waiter = await Waiter.create({
      name,
      isAvailable,
      locationId,
      createdBy,
      isSupplier,
      userId: user ? user.id : null,
    });

    res.status(201).json({
      success: true,
      data: {
        waiter,
        user: user
          ? {
              id: user.id,
              name: user.name,
              email: user.email,
              isWaiter: user.isWaiter,
            }
          : null,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Get All Waiters
exports.getAllWaiter = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 100;
    const offset = parseInt(req.query.offset) || 0;

    const where = { isDeleted: false };

    if (req.query.search)
      where.name = { [Op.iLike]: `%${req.query.search}%` };

    if (req.query.locationId)
      where.locationId = req.query.locationId;

    if (req.user.locationId)
      where.locationId = req.user.locationId;

    if (req.query.isAvailable)
      where.isAvailable = req.query.isAvailable === "true";

    if (req.query.isSupplier)
      where.isSupplier = req.query.isSupplier === "true";

    const totalCount = await Waiter.count({ where });

    const waiters = await Waiter.findAll({
      where,
      limit,
      offset,
      order: [["createdAt", "DESC"]],
      include: [
        { model: Location, as: "location", attributes: ["id", "name"] },
        { model: Users, as: "creator", attributes: ["id", "name"] },
        { model: Users, as: "user", attributes: ["id", "name", "email"] },
      ],
    });

    const formatted = waiters.map((w) => ({
      id: w.id,
      name: w.name,
      isAvailable: w.isAvailable,
      isSupplier: w.isSupplier,
      image: w.image,
      locationId: w.location ? w.location.id : null,
      locationName: w.location ? w.location.name : null,
      createdBy: w.creator ? w.creator.name : null,
      createdAt: w.createdAt,
      updatedAt: w.updatedAt,
      statusText: w.isAvailable ? "Available" : "Unavailable",
      user: w.user
        ? {
            id: w.user.id,
            name: w.user.name,
            email: w.user.email,
           // isWaiter: w.user.isWaiter,
          }
        : null,
    }));

    res.status(200).json({ success: true, data: formatted, totalCount });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Get Waiter by ID
exports.getWaiterById = async (req, res) => {
  try {
    const waiter = await Waiter.findOne({
      where: { id: req.params.id, isDeleted: false },
      include: [
        { model: Location, as: "location", attributes: ["id", "name"] },
        { model: Users, as: "creator", attributes: ["id", "name"] },
        { model: Users, as: "user", attributes: ["id", "name", "email"] },
        //, "isWaiter"
      ],
    });

    if (!waiter)
      return res.status(404).json({ success: false, message: "Waiter not found" });

    res.status(200).json({ success: true, data: waiter });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// // 🟢 Update Waiter
exports.updateWaiter = async (req, res) => {
  try {
    const { name, email, password, locationId, isSupplier, isAvailable } = req.body;

    const actualLocationId = Number(locationId?.id || locationId);
    if (!actualLocationId)
      return res.status(400).json({ success: false, message: "locationId is required" });

    const waiter = await Waiter.findByPk(req.params.id, {
      include: [{ model: Users, as: "user" }],
    });
    if (!waiter)
      return res.status(404).json({ success: false, message: "Waiter not found" });

    const existing = await Waiter.findOne({
      where: {
        name,
        locationId:actualLocationId,
        id: { [Op.ne]: req.params.id },
        isDeleted: false,
      },
    });
    if (existing)
      return res.status(400).json({ success: false, message: "Waiter name already exists" });

    // Handle supplier user creation/update
    let user = waiter.user;

    if (isSupplier === true && !user) {
      if (!email || !password)
        return res.status(400).json({ success: false, message: "Email and password are required" });
      const hashedPassword = await bcrypt.hash(password, 10);
      user = await Users.create({
        name,
        email,
        password: hashedPassword,
        locationId:actualLocationId,
        active: isAvailable,
      });
    } else if (user) {
      const updateData = {};
      if (name) updateData.name = name;
      if (email) updateData.email = email;
      if (password) updateData.password = await bcrypt.hash(password, 10);
      updateData.active = isAvailable;
      await user.update(updateData);
    }

    await waiter.update({
      name,
      isAvailable,
      locationId:actualLocationId,
      isSupplier,
      userId: user ? user.id : null,
      updatedAt: new Date(),
    });

    res.status(200).json({ success: true, data: waiter });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};






// 🟢 Delete Waiter
exports.deleteWaiter = async (req, res) => {
  try {
    const waiter = await Waiter.findByPk(req.params.id);
    if (!waiter)
      return res.status(404).json({ success: false, message: "Waiter not found" });

    const waiterInOrder = await Order.findOne({
      where: { waiter: waiter.id, isDeleted: false },
    });
    if (waiterInOrder)
      return res.status(400).json({
        success: false,
        message:
          "Cannot delete waiter. It is already in an order. You can disable the waiter instead.",
      });

    await waiter.update({ isDeleted: true });
    if (waiter.userId) {
      await Users.destroy({ where: { id: waiter.userId } });
    }

    res.status(200).json({ success: true, message: "Waiter deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Get Counter Waiter Names
exports.getAllCounterWaitername = async (req, res) => {
  try {

    
    const locationId = req.user?.locationId;

    const waiters = await Waiter.findAll({
      where: { locationId, isDeleted: false },
      attributes: ["id", "name"],
      include: [{ model: Users, as: "user", attributes: ["email"] },
    { model: Location, as: "location", attributes: ["locationId"] }],
    });

    const formatted = waiters.map((w) => ({
      id: w.id,
      name: w.name,
      email: w.user ? w.user.email : null,
    }));

    res.status(200).json({ success: true, data: formatted });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
