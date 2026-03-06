module.exports = (db, Sequelize) => {
  const DailyStockSnapshot = db.define(
    "DailyStockSnapshot",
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
      date: {
        type: Sequelize.DATEONLY,
        allowNull: false,
      },
      openingQty: {
        type: Sequelize.FLOAT,
        defaultValue: 0,
      },
      closingQty: {
        type: Sequelize.FLOAT,
        defaultValue: 0,
      },
      totalIn: {
        type: Sequelize.FLOAT,
        defaultValue: 0,
      },
      totalOut: {
        type: Sequelize.FLOAT,
        defaultValue: 0,
      },
      valuation: {
        type: Sequelize.FLOAT,
        defaultValue: 0,
      },
      locationId: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      createdAt: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.NOW,
      },
      updatedAt: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.NOW
      },
      isDeleted: {
        type: Sequelize.BOOLEAN,
        defaultValue: false
      },
      user_id: {
        type: Sequelize.INTEGER,
        allowNull: false
      },
      company_id: {
        type: Sequelize.INTEGER,
        // allowNull: false
      }
    },
    {
      tableName: "dailystocksnapshot",
      underscored: true,
      schema: "pos", 
    }
  );

  // Associations
  DailyStockSnapshot.associate = (models) => {
    DailyStockSnapshot.belongsTo(models.RawProduct, {
      foreignKey: "productId",
      as: "product",
    });

    DailyStockSnapshot.belongsTo(models.Location, {
      foreignKey: "locationId",
      as: "location",
    });
  };

  return DailyStockSnapshot;
};
