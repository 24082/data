module.exports = (db, Sequelize) => {
  const Category = db.define(
    "category",
    {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      name: {
        type: Sequelize.STRING(50),
        allowNull: false,
        validate: {
          notEmpty: { msg: "Please add a category name" },
          len: {
            args: [1, 50],
            msg: "Name can not be more than 50 characters",
          },
        },
      },
      isDefault: {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
      },
      image: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      sortOrder: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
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
      tableName: "category",
      underscored: true,
      schema: "pos",
    },
  );

  // Associations
  Category.association = (models) => {
    Category.belongsTo(models.Location, {
    foreignKey: "locationId",
    as: "location",
  });
    Category.belongsTo(models.users, {
      foreignKey: "createdBy",
      as: "creator",
    });
    Category.hasMany(models.Product, {
      foreignKey: "categoryId",
      as: "products",
    });
  };

  return Category;
};
