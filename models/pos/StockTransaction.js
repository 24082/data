module.exports = (db, Sequelize) => {
  const StockTransaction = db.define(
    "stock_transaction",
    {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      billNumber: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
      },
      type: {
        type: Sequelize.ENUM("IN", "OUT"),
        allowNull: false,
      },
      stockOutCategoryId: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      totalDeduction: {
        type: Sequelize.FLOAT,
        defaultValue: 0,
      },
      totalAdditionalCharge: {
        type: Sequelize.FLOAT,
        defaultValue: 0,
      },
      totalAmount: {
        type: Sequelize.FLOAT,
        defaultValue: 0,
      },
      totalTax: {
        type: Sequelize.FLOAT,
        defaultValue: 0,
      },
      grandTotal: {
        type: Sequelize.FLOAT,
        defaultValue: 0,
      },
      supplierId: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      returnOf: {
        type: Sequelize.INTEGER,
        allowNull: true,
        comment: "Reference to another StockTransaction (for returns)",
      },
      isVegetable: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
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
      tableName: "stock_transaction",
      underscored: true,
      schema: "pos",
    }
  );

  // 🧠 Associations
  StockTransaction.associate = (models) => {
    StockTransaction.belongsTo(models.supplier, {
      foreignKey: "supplierId",
      as: "supplier",
    });
    StockTransaction.belongsTo(models.stock_out_category, {
      foreignKey: "stockOutCategoryId",
      as: "stockOutCategory",
    });
    StockTransaction.belongsTo(models.users, {
      foreignKey: "createdBy",
      as: "creator",
    });
    StockTransaction.hasMany(models.stock_transaction_item, {
      foreignKey: "stockTransactionId",
      as: "items",
    });
    StockTransaction.belongsTo(models.stock_transaction, {
      foreignKey: "returnOf",
      as: "returnReference",
    });
  };

  // 🔢 Auto-increment bill number logic (simulating the Mongoose pre-save)
  StockTransaction.beforeCreate = async (transaction, options) => {
    const last = await StockTransaction.findOne({
      where: { type: transaction.type },
      order: [["billNumber", "DESC"]],
      attributes: ["billNumber"],
    });
    transaction.billNumber = last ? last.billNumber + 1 : 1;
  };

  return StockTransaction;
};
