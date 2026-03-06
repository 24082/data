module.exports = (db, Sequelize) => {
  const Discount = db.define(
    "Discount",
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
      discountType: {
        type: Sequelize.ENUM("FIXED", "PERCENTAGE"),
        allowNull: false,
      },
      value: {
        type: Sequelize.FLOAT,
        allowNull: false,
      },
      maxDiscountAmount: {
        type: Sequelize.FLOAT,
        allowNull: true,
        defaultValue: 0,
      },
      minimumQuantity: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 1,
      },
      isAllProducts: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      isActive: {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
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
      tableName: "discounts",
      underscored: true,
      schema: "pos",
    }
  );

  // 🧩 Associations
  Discount.associate = (models) => {
    // A discount belongs to a user (creator)
    Discount.belongsTo(models.User, {
      foreignKey: "createdBy",
      as: "creator",
    });

    // Many-to-Many relationship with products
    Discount.belongsToMany(models.Product, {
      through: "DiscountApplicableProducts",
      as: "applicableProducts",
      foreignKey: "discountId",
      otherKey: "productId",
    });
  };

  return Discount;
};
