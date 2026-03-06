module.exports = (sequelize, DataTypes) => {
  const UserShift = sequelize.define(
    "UserShift", // Model name
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      locationId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      timing: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      createdAt: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
      updatedAt: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
    },
    {
      tableName: "UserShifts",
      schema: "pos", // optional, if using schema
      underscored: true,
    }
  );

  // Associations
  UserShift.associate = (models) => {
    UserShift.belongsTo(models.User, { foreignKey: "userId", as: "user" });
    UserShift.belongsTo(models.Location, { foreignKey: "locationId", as: "location" });
  };

  return UserShift;
};
