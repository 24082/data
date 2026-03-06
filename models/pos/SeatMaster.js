module.exports = (db, Sequelize) => {
  const SeatMaster = db.define(
    "seatmaster",
    {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      TableId: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      SeatNo: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      Status: {
        type: Sequelize.STRING(50),
        allowNull: false,
      },
      ColorCode: {
        type: Sequelize.STRING(50),
        allowNull: false,
      },
      isDefault: {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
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
      tableName: "seatmaster",
      underscored: true,
      schema: "pos",
    }
  );
    SeatMaster.association = (models) => {
    SeatMaster.belongsTo(models.Table, {
      foreignKey: 'TableId',
      as: 'table'
    });
    SeatMaster.belongsTo(models.Location, {
      foreignKey: 'locationId',
      as: 'location'
    });
    SeatMaster.belongsTo(models.users, {
      foreignKey: 'createdBy',
      as: 'creator'
    });
  };



  return SeatMaster;
};
