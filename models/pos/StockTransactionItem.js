module.exports = (db, Sequelize) => {
  const StockTransactionItem = db.define(
    "stock_transaction_item",
    {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      productId: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      stockTransactionId: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      qty: {
        type: Sequelize.FLOAT,
        allowNull: false,
      },
      unitCode: {
        type: Sequelize.STRING(20),
        allowNull: false,
      },
      unitPrice: {
        type: Sequelize.FLOAT,
        allowNull: false,
      },
      beforeQty: {
        type: Sequelize.FLOAT,
        defaultValue: 0,
      },
      afterQty: {
        type: Sequelize.FLOAT,
        allowNull: false,
      },
      cgstPercent: {
        type: Sequelize.FLOAT,
        defaultValue: 0,
      },
      sgstPercent: {
        type: Sequelize.FLOAT,
        defaultValue: 0,
      },
      cgstAmount: {
        type: Sequelize.FLOAT,
        defaultValue: 0,
      },
      sgstAmount: {
        type: Sequelize.FLOAT,
        defaultValue: 0,
      },
      lineTotal: {
        type: Sequelize.FLOAT,
        defaultValue: 0,
      },
      lineGrandTotal: {
        type: Sequelize.FLOAT,
        defaultValue: 0,
      },
      isVegetable: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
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
      tableName: "stock_transaction_item",
      underscored: true,
      schema: "pos",
    }
  );

  // 🧠 Associations
  StockTransactionItem.associate = (models) => {
    StockTransactionItem.belongsTo(models.raw_product, {
      foreignKey: "productId",
      as: "product",
    });
    StockTransactionItem.belongsTo(models.stock_transaction, {
      foreignKey: "stockTransactionId",
      as: "transaction",
    });
  };

  return StockTransactionItem;
};
