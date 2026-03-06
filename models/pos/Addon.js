//waitersD

module.exports = (db, Sequelize) => {
  const Addon = db.define(
    "addon",
    {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      name: {
        type: Sequelize.STRING(50),
        allowNull: false,
      },
      maxQuantity: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      price: {
        type: Sequelize.FLOAT,
        allowNull: false,
      },
      isDefault: {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
      },
      isFree: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      categoryId: {
        type: Sequelize.INTEGER,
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
      tableName: "addon",
      underscored: true,
      schema: "pos",
    }
  );

  // Associations
  Addon.association = (models) => {
    Addon.belongsTo(models.Category, {
      foreignKey: "categoryId",
      as: "category",
    });
    Addon.belongsTo(models.Location, {
      foreignKey: "locationId",
      as: "location",
    });
    Addon.belongsTo(models.users, {
      foreignKey: "createdBy",
      as: "creator",
    });
    // Many-to-Many with Products
    Addon.belongsToMany(models.Product, {
      through: "product_addons",
      as: "products",
      foreignKey: "addonId",
      otherKey: "productId",
      schema: "pos",
    });
  };

  return Addon;
};
