module.exports = (db, Sequelize) => {
  const Expenses = db.define(
    "Expenses",
    {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      date: {
        type: Sequelize.DATEONLY,
        allowNull: false,
        defaultValue: Sequelize.NOW,
      },
      categoryId: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      name: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      amount: {
        type: Sequelize.FLOAT,
        allowNull: false,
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
      createdAt: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.NOW,
      },
      updatedAt: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.NOW,
      },
      isDeleted: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      company_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
    },
    {
      tableName: "expenses",
      underscored: true,
      schema: "pos",
    }
  );

  // 🧩 Associations
  Expenses.associate = (models) => {
    Expenses.belongsTo(models.ExpensesCategory, {
      foreignKey: "categoryId",
      as: "category",
    });

    Expenses.belongsTo(models.Location, {
      foreignKey: "locationId",
      as: "location",
    });

    Expenses.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "creator",
    });
  };

  return Expenses;
};
