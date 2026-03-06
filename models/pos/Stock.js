module.exports = (db, Sequelize) => {
  const Stock = db.define(
    "stock",
    {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      date: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      supplierId: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      stockId: {
        type: Sequelize.STRING(30),
        unique: true,
        allowNull: false,
      },
      taxType: {
        type: Sequelize.ENUM("inclusive", "exclusive", "none"),
        allowNull: false,
      },
      subTotal: {
        type: Sequelize.FLOAT,
        allowNull: false,
        defaultValue: 0,
      },
      taxTotal: {
        type: Sequelize.FLOAT,
        allowNull: false,
        defaultValue: 0,
      },
      finalAmount: {
        type: Sequelize.FLOAT,
        allowNull: false,
        defaultValue: 0,
      },
      locationId: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      createdBy: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      isDeleted: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      createdAt: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.NOW,
      },
      updatedAt: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.NOW,
      },
    },
    {
      tableName: "stock",
      underscored: true,
      schema: "pos",
    }
  );

  // 🧠 Associations
  Stock.association = (models) => {
    Stock.belongsTo(models.Supplier, {
      foreignKey: "supplierId",
      as: "supplier",
    });
    Stock.belongsTo(models.Location, {
      foreignKey: "locationId",
      as: "location",
    });
    Stock.belongsTo(models.users, {
      foreignKey: "createdBy",
      as: "creator",
    });
    Stock.hasMany(models.StockProduct, {
      foreignKey: "stockId",
      as: "products",
    });
    Stock.hasMany(models.SupplierPayment, {
      foreignKey: "stockId",
      as: "payments",
    });
  };

  // 🔢 Auto-generate stockId (e.g., STO-202602-0001)
  Stock.beforeCreate = async (instance) => {
    const date = new Date(instance.date || new Date());
    const dateStr = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, "0")}`;
    const prefix = `STO-${dateStr}-`;

    const lastStock = await Stock.findOne({
      where: { stockId: { [Sequelize.Op.like]: `${prefix}%` } },
      order: [["stockId", "DESC"]],
    });

    let sequenceNumber = 1;
    if (lastStock) {
      const parts = lastStock.stockId.split("-");
      sequenceNumber = parseInt(parts[2], 10) + 1;
    }

    instance.stockId = `${prefix}${String(sequenceNumber).padStart(4, "0")}`;
  };

  return Stock;
};
