module.exports = (db, Sequelize) => {
  const Supplier = db.define(
    "supplier",
    {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      name: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      companyName: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      address: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      contactNumber: {
        type: Sequelize.STRING(20),
        allowNull: false,
      },
      email: {
        type: Sequelize.STRING(100),
        allowNull: true,
      },
      gstNumber: {
        type: Sequelize.STRING(50),
        allowNull: true,
      },
      locationId: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      createdBy: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      isDefault: {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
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
      tableName: "supplier",
      underscored: true,
      schema: "pos",
    }
  );

  // 🧠 Associations
  Supplier.associate = (models) => {
    Supplier.belongsTo(models.location, {
      foreignKey: "locationId",
      as: "location",
    });
    Supplier.belongsTo(models.users, {
      foreignKey: "createdBy",
      as: "creator",
    });
    Supplier.hasMany(models.stock, {
      foreignKey: "supplierId",
      as: "stocks",
    });
    Supplier.hasMany(models.supplier_payment, {
      foreignKey: "supplierId",
      as: "payments",
    });
  };

  return Supplier;
};
