module.exports = (db, Sequelize) => {
  const StockProduct = db.define(
    "stock_product",
    {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      stockId: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      productId: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      qty: {
        type: Sequelize.FLOAT,
        allowNull: false,
        validate: {
          min: { args: [0], msg: "Quantity must be at least 0" },
        },
      },
      tax1: {
        type: Sequelize.FLOAT,
        defaultValue: 0,
      },
      tax2: {
        type: Sequelize.FLOAT,
        defaultValue: 0,
      },
      tax1Amt: {
        type: Sequelize.FLOAT,
        defaultValue: 0,
      },
      tax2Amt: {
        type: Sequelize.FLOAT,
        defaultValue: 0,
      },
      amount: {
        type: Sequelize.FLOAT,
        allowNull: false,
        validate: {
          min: { args: [0], msg: "Amount must be at least 0" },
        },
      },
      total: {
        type: Sequelize.FLOAT,
        allowNull: false,
        validate: {
          min: { args: [0], msg: "Total must be at least 0" },
        },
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
      tableName: "stock_product",
      underscored: true,
      schema: "pos",
    }
  );

  // 🧠 Associations
  StockProduct.association = (models) => {
    StockProduct.belongsTo(models.Stock, {
      foreignKey: "stockId",
      as: "stock",
    });
    StockProduct.belongsTo(models.Product, {
      foreignKey: "productId",
      as: "product",
    });
    StockProduct.belongsTo(models.Location, {
      foreignKey: "locationId",
      as: "location",
    });
    StockProduct.belongsTo(models.users, {
      foreignKey: "createdBy",
      as: "creator",
    });
  };

  return StockProduct;
};
