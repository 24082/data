module.exports = (db, Sequelize) => {

  const OpeningStock = db.define(
    "OpeningStock",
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
      qty: {
        type: Sequelize.DOUBLE,
        allowNull: false,
      },
      unitCode: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      unitPrice: {
        type: Sequelize.DOUBLE,
        allowNull: false,
      },
      totalPrice: {
        type: Sequelize.DOUBLE,
        allowNull: false,
        defaultValue: 0,
      },
      isVegetable: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      createdBy: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      updatedBy: {
        type: Sequelize.INTEGER,
        allowNull: true,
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
      tableName: "opening_stocks",
      underscored: true,
      schema: "pos",
      hooks: {
        beforeCreate: (openingStock) => {
          openingStock.totalPrice =
            Number(openingStock.qty) * Number(openingStock.unitPrice);
          openingStock.createdAt = new Date();
          openingStock.updatedAt = new Date();
        },
        beforeUpdate: (openingStock) => {
          openingStock.totalPrice =
            Number(openingStock.qty) * Number(openingStock.unitPrice);
          openingStock.updatedAt = new Date();
        },
      },
    }
  );

  // Associations
  OpeningStock.associate = (models) => {
    OpeningStock.belongsTo(models.RawProduct, {
      as: "product",
      foreignKey: "productId",
    });
    OpeningStock.belongsTo(models.User, { as: "creator", foreignKey: "createdBy" });
    OpeningStock.belongsTo(models.User, { as: "updater", foreignKey: "updatedBy" });
  };

  return OpeningStock;
};
