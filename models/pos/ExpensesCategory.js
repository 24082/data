module.exports = (db, Sequelize) => {
  const ExpensesCategory = db.define(
    "ExpensesCategory", 
    {
      name: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      description: {
        type: Sequelize.TEXT,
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
      tableName: "ExpensesCategories",
      underscored: true,
      schema: "pos",
    }
  );

  // Associations
  ExpensesCategory.associate = (models) => {
    ExpensesCategory.belongsTo(models.Location, {
      as: "location",
      foreignKey: "locationId",
    });
    ExpensesCategory.belongsTo(models.User, {
      as: "creator",
      foreignKey: "createdBy",
    });
  };

  return ExpensesCategory;
};
