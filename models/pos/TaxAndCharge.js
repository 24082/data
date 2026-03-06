module.exports = (db, Sequelize) => {
  const TaxAndCharge = db.define(
    "tax_and_charge",
    {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      name: {
        type: Sequelize.STRING(100),
        allowNull: false,
        validate: {
          notEmpty: { msg: "Please add a name" },
        },
      },
      percentage: {
        type: Sequelize.FLOAT,
        allowNull: false,
        validate: {
          min: {
            args: [0],
            msg: "Percentage must be positive",
          },
        },
      },
      isDefault: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      isInclusive: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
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
      tableName: "tax_and_charge",
      underscored: true,
      schema: "pos",
    }
  );

  // 🧠 Associations
  TaxAndCharge.associate = (models) => {
    TaxAndCharge.belongsTo(models.users, {
      foreignKey: "createdBy",
      as: "creator",
    });
  };

  return TaxAndCharge;
};
