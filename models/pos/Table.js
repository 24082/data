module.exports = (db, Sequelize) => {
  const Table = db.define(
    "table",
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
      isDefault: {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
      },
      image: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      TotalSeats: {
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
      tableName: "table",
      underscored: true,
      schema: "pos",
    }
  );

  Table.association = (models) => {
    Table.belongsTo(models.Location, {
      foreignKey: 'locationId',
      as: 'location'
    });
    Table.belongsTo(models.users, {
      foreignKey: 'createdBy',
      as: 'creator'
    })
  };


  return Table;
};
