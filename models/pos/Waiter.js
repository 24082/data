module.exports = (db, Sequelize) => {
  const Waiter = db.define(
    "waiter",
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
      isAvailable: {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
      },
      image: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      isSupplier: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      locationId: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      userId: {
        type: Sequelize.INTEGER,
        allowNull: true,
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
      tableName: "waiter",
      underscored: false,
      schema: "pos",
    }
  );

  // 🧠 Associations
  Waiter.association = (models) => {
    Waiter.belongsTo(models.Location, {
      foreignKey: "locationId",
      as: "location",
    });
    Waiter.belongsTo(models.users, {
      foreignKey: "userId",
      as: "user",
    });
    Waiter.belongsTo(models.users, {
      foreignKey: "createdBy",
      as: "creator",
    });
  };

  return Waiter;
};
