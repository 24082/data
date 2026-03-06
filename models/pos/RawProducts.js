module.exports = (db, Sequelize) => {
  const RawProduct = db.define(
    "raw_product",
    {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      name: {
        type: Sequelize.STRING(100),
        allowNull: false,
        trim: true,
      },
      unitCode: {
        type: Sequelize.STRING(20),
        allowNull: false,
        trim: true,
      },
      qty: {
        type: Sequelize.FLOAT,
        defaultValue: 0,
      },
      unitPrice: {
        type: Sequelize.FLOAT,
        defaultValue: 0,
      },
      totalPrice: {
        type: Sequelize.FLOAT,
        defaultValue: 0,
      },
      isActive: {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
      },
      isVegetable: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      isDeleted: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      lastUpdatedBy: {
        type: Sequelize.INTEGER,
        allowNull: false,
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
      tableName: "raw_product",
      underscored: true,
      schema: "pos",
    }
  );

  // 🧠 Associations
  RawProduct.associate = (models) => {
    RawProduct.belongsTo(models.users, {
      foreignKey: "lastUpdatedBy",
      as: "updatedByUser",
    });
    RawProduct.hasMany(models.stock_transaction_item, {
      foreignKey: "productId",
      as: "stockTransactions",
    });
  };

  // 🕓 Auto-update `updatedAt` timestamp before save/update
  RawProduct.beforeSave((instance) => {
    instance.updatedAt = new Date();
  });

  return RawProduct;
};
