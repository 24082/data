module.exports = (db, Sequelize) => {
  const SupplierPayment = db.define(
    "supplier_payment",
    {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      supplierId: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      stockId: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      date: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.NOW,
      },
      paymentAmount: {
        type: Sequelize.FLOAT,
        allowNull: false,
        validate: {
          min: { args: [0], msg: "Payment amount must be positive" },
        },
      },
      paymentMethod: {
        type: Sequelize.STRING(50),
        allowNull: false,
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
      tableName: "supplier_payment",
      underscored: true,
      schema: "pos",
    }
  );

  // 🧠 Associations
  SupplierPayment.associate = (models) => {
    SupplierPayment.belongsTo(models.supplier, {
      foreignKey: "supplierId",
      as: "supplier",
    });
    SupplierPayment.belongsTo(models.stock, {
      foreignKey: "stockId",
      as: "stock",
    });
    SupplierPayment.belongsTo(models.location, {
      foreignKey: "locationId",
      as: "location",
    });
    SupplierPayment.belongsTo(models.users, {
      foreignKey: "createdBy",
      as: "creator",
    });
  };

  return SupplierPayment;
};
