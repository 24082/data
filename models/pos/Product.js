module.exports = (db, Sequelize) => {
  const Product = db.define(
    "product",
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
      tamilname: {
        type: Sequelize.STRING(100),
        allowNull: false,
      },
      categoryId: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      basePrice: {
        type: Sequelize.FLOAT,
        allowNull: false,
        validate: { min: 0 },
      },
      parcelPrice: {
        type: Sequelize.FLOAT,
        allowNull: false,
        validate: { min: 0 },
      },
      acPrice: {
        type: Sequelize.FLOAT,
        allowNull: false,
        validate: { min: 0 },
      },
      hdPrice: {
        type: Sequelize.FLOAT,
        allowNull: false,
        validate: { min: 0 },
      },
      swiggyPrice: {
        type: Sequelize.FLOAT,
        allowNull: false,
        validate: { min: 0 },
      },
      hasAddons: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      image: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      tax1: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      tax2: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      isStock: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      dailyStockClear: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      sortOrder: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
      },
      isDefault: {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
      },
      locationId: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      shortCode: {
        type: Sequelize.STRING(20),
        unique: true,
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
      quantity:{
        type:Sequelize.STRING,
        allowNull:false
      },
      unitId:{
        type:Sequelize.INTEGER,
        allowNull:false
      }
    },
    {
      tableName: "product",
      underscored: true,
      schema: "pos",
    }
  );

  // 🧠 Associations
  Product.association = (models) => {
    Product.belongsTo(models.Category, {
      foreignKey: "categoryId",
      as: "category",
    });
    Product.belongsTo(models.Location, {
      foreignKey: "locationId",
      as: "location",
    });
    Product.belongsTo(models.users, {
      foreignKey: "createdBy",
      as: "creator",
    });
    Product.belongsTo(models.TaxAndCharge, {
      foreignKey: "tax1",
      as: "taxOne",
    });
    Product.belongsTo(models.TaxAndCharge, {
      foreignKey: "tax2",
      as: "taxTwo",
    });
    Product.hasMany(models.StockProduct, {
      foreignKey: "productId",
      as: "stockEntries",
    });
    Product.hasMany(models.Addon, {
      foreignKey: "productId",
      as: "addons",
    });
  };

  // 🕓 Auto update timestamps
  Product.beforeSave((product) => {
    product.updatedAt = new Date();
  });

  return Product;
};
