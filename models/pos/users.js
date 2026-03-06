
module.exports = (db, Sequelize) => {
  let Users = db.define(
    "users",
    {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false
      },
      name: {
        type: Sequelize.STRING,
        allowNull: false
      },
      password: {
        type: Sequelize.STRING,
        allowNull: false
      },
      phone: {
        type: Sequelize.STRING,
        allowNull: true
      },
      email: {
        type: Sequelize.STRING,
        allowNull: false,
        unique: true
      },
      description: {
        type: Sequelize.STRING,
        allowNull: true
      },
      role_id: {
        type: Sequelize.INTEGER,
        allowNull: false
      },
      active: {
        type: Sequelize.BOOLEAN,
        defaultValue: true
      },
      isDeleted: {
        type: Sequelize.BOOLEAN,
        defaultValue: false
      },
      createdAt: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.NOW
      },
      modifiedAt: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.NOW
      },
      company_id: {
        type: Sequelize.INTEGER,
        // allowNull: false
      }
    },
    {
      tableName: "users",
      underscored: true,
      schema: "pos",
    }
  );
  Users.association = (models) => {
    Users.belongsTo(models.Company, {
      foreignKey: 'company_id',
      as: 'company'
    });
  };
  return Users;
};
