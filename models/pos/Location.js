module.exports = (db, Sequelize) => {
  const Location = db.define(
    "location",
    {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      name: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      description: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      sortOrder: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
      },
      setDefault: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      address: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      city: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      state: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      zipCode: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      contactNumber: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      email: {
        type: Sequelize.STRING,
        validate: {
          isEmail: {
            msg: "Please add a valid email address",
          },
        },
      },
      gstNumber: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      printType: {
        type: Sequelize.ENUM("58MM", "80MM"),
        allowNull: true,
      },
      isDefault: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      connectionType: {
        type: Sequelize.ENUM("WIFI", "ETHERNET"),
        defaultValue: "WIFI",
      },
      ipAddress: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      thermalIp: {
        type: Sequelize.STRING,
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
    },
    {
      tableName: "location",
      schema: "pos",
      underscored: true,
    }
  );
  Location.associate = (models) => {
  Location.hasMany(models.Category, {
    foreignKey: "locationId",
    as: "categories",
  });
};
  return Location;
};
