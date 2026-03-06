module.exports = (db, Sequelize) => {
  const StockOutCategory = db.define(
    "stock_out_category",
    {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      name: {
        type: Sequelize.STRING(100),
        allowNull: false,
        unique: true,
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
      tableName: "stock_out_category",
      underscored: true,
      schema: "pos",
    }
  );

  // Auto-update timestamp before save
  StockOutCategory.beforeSave((instance) => {
    instance.updatedAt = new Date();
  });

  // 🧠 Associations
  StockOutCategory.associate = (models) => {
    StockOutCategory.hasMany(models.stock_transaction, {
      foreignKey: "stockOutCategoryId",
      as: "transactions",
    });
  };

  return StockOutCategory;
};
