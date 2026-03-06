const UnitManagement = require("../../models").UnitManagement;
const { Op } = require("sequelize");

// 🟢 Create Unit Management
exports.createUnitManagement = async (req, res) => {
    try {
        const { name, description, locationId } = req.body;
        const createdBy = req.user?.id;

        if (!locationId)
            return res.status(400).json({ success: false, message: "locationId is required" });

        if (!name)
            return res.status(400).json({ success: false, message: "name is required" });

        const existing = await UnitManagement.findOne({
            where: { name, locationId, isDeleted: false },
        });

        if (existing)
            return res.status(400).json({ success: false, message: "Unit already exists" });

        const deleted = await UnitManagement.findOne({
            where: { name, locationId,isDeleted: true },
        });

        if (deleted) {
            await deleted.update({ description, createdBy, isDeleted: false, updatedAt: new Date() });
            return res.status(200).json({ success: true, message: "Unit restored", data: deleted });
        }

        const unit = await UnitManagement.create({
            name,
            description,
            locationId,
            createdBy,
        });

        res.status(201).json({ success: true, data: unit });
    } catch (error){
        res.status(500).json({ success: false, message: error.message });
    }
};


// 🟢 Get All Unit Management
exports.getAllUnitManagement = async (req, res) => {
    try {
        const units = await UnitManagement.findAll({
            order: [["createdAt", "DESC"]],
        });

        res.status(200).json({ success: true, data: units });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// 🟡 Update Unit Management
exports.updateUnitManagement = async (req, res) => {
    try {
        const { name, description, locationId } = req.body;

        if (!locationId)
            return res.status(400).json({ success: false, message: "locationId is required" });

        const unit = await UnitManagement.findByPk(req.params.id);
        if (!unit)
            return res.status(404).json({ success: false, message: "Unit not found" });

        const existing = await UnitManagement.findOne({
            where: {
                name,
                locationId,
                id: { [Op.ne]: req.params.id },
                isDeleted: false,
            },
        });

        if (existing)
            return res.status(400).json({ success: false, message: "Unit name already exists" });

        await unit.update({
            name,
            description,
            locationId,
            updatedAt: new Date(),
        });

        res.status(200).json({ success: true, data: unit });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// 🔴 Delete Unit Management (Soft Delete)
exports.deleteUnitManagement = async (req, res) => {
    try {
        const unit = await UnitManagement.findByPk(req.params.id);
        if (!unit)
            return res.status(404).json({ success: false, message: "Unit not found" });

        if (unit.isDeleted)
            return res.status(400).json({ success: false, message: "Unit already deleted" });

        await unit.update({ isDeleted: true });

        res.status(200).json({ success: true, message: "Unit deleted successfully" });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
