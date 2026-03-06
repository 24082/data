const Seat = require("../../models").SeatMaster;
const Table = require("../../models").Table;
const Location = require("../../models").Location;
const Users = require("../../models").users;
const { Op } = require("sequelize");

// 🟢 Create Seat(s)
exports.createSeat = async (req, res) => {
  try {
    const { TableId, SeatNo, Status, ColorCode, locationId } = req.body;
    const createdBy = req.user?.id;

    if (!TableId || !SeatNo || !locationId)
      return res.status(400).json({ success: false, message: "TableId, SeatNo, and locationId are required" });

    const existing = await Seat.findOne({
      where: { TableId, SeatNo, isDeleted: false },
    });

    if (existing)
      return res.status(400).json({ success: false, message: "Seat number already exists for this table" });

    const seat = await Seat.create({
      TableId,
      SeatNo,
      Status: Status || "Free",
      ColorCode: ColorCode || "#FFFFFF",
      locationId,
      createdBy,
    });

    res.status(201).json({ success: true, data: seat });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Get All Seats
exports.getAllSeats = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 100;
    const offset = parseInt(req.query.offset) || 0;
    const where = { isDeleted: false };

    if (req.query.TableId) where.TableId = req.query.TableId;
    if (req.query.locationId) where.locationId = req.query.locationId;
    if (req.query.Status) where.Status = req.query.Status;

    const totalCount = await Seat.count({ where });

    const seats = await Seat.findAll({
      where,
      limit,
      offset,
      order: [["TableId", "ASC"], ["SeatNo", "ASC"]],
      include: [
        { model: Table, as: "table", attributes: ["id", "name"] },
        { model: Location, as: "location", attributes: ["id", "name"] },
        { model: Users, as: "creator", attributes: ["id", "name"] },
      ],
    });

    const formatted = seats.map((s) => ({
      id: s.id,
      TableId: s.TableId,
      TableName: s.table ? s.table.name : null,
      SeatNo: s.SeatNo,
      Status: s.Status,
      ColorCode: s.ColorCode,
      locationId: s.location ? s.location.id : null,
      locationName: s.location ? s.location.name : null,
      createdBy: s.creator ? s.creator.name : null,
      createdAt: s.createdAt,
      updatedAt: s.updatedAt,
    }));

    res.status(200).json({ success: true, data: formatted, totalCount });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Get Seat by ID
exports.getSeatById = async (req, res) => {
  try {
    const seat = await Seat.findOne({
      where: { id: req.params.id, isDeleted: false },
      include: [
        { model: Table, as: "table", attributes: ["id", "name"] },
        { model: Location, as: "location", attributes: ["id", "name"] },
        { model: Users, as: "creator", attributes: ["id", "name"] },
      ],
    });

    if (!seat)
      return res.status(404).json({ success: false, message: "Seat not found" });

    res.status(200).json({ success: true, data: seat });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Update Seat
exports.updateSeat = async (req, res) => {
  try {
    const { TableId, SeatNo, Status, ColorCode, locationId } = req.body;

    const seat = await Seat.findByPk(req.params.id);
    if (!seat)
      return res.status(404).json({ success: false, message: "Seat not found" });

    const existing = await Seat.findOne({
      where: {
        TableId,
        SeatNo,
        id: { [Op.ne]: req.params.id },
        isDeleted: false,
      },
    });

    if (existing)
      return res.status(400).json({ success: false, message: "Seat number already exists for this table" });

    await seat.update({
      TableId,
      SeatNo,
      Status,
      ColorCode,
      locationId,
      updatedAt: new Date(),
    });

    res.status(200).json({ success: true, data: seat });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Delete Seat (Soft Delete)
exports.deleteSeat = async (req, res) => {
  try {
    const seat = await Seat.findByPk(req.params.id);
    if (!seat)
      return res.status(404).json({ success: false, message: "Seat not found" });

    await seat.update({ isDeleted: true });
    res.status(200).json({ success: true, message: "Seat deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// 🟢 Get Seats by Table ID (for Order Screen)
exports.getSeatsByTableId = async (req, res) => {
  try {
    const { tableId } = req.params;

    const seats = await Seat.findAll({
      where: { TableId: tableId, isDeleted: false },
      order: [["SeatNo", "ASC"]],
    });

    const formatted = seats.map((s) => ({
      id: s.id,
      SeatNo: s.SeatNo,
      Status: s.Status,
      ColorCode: s.ColorCode,
    }));

    res.status(200).json({ success: true, data: formatted });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
