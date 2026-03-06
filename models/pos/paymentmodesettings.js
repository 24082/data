module.exports = (db, Sequelize) => {
  let PaymentModeSettings = db.define(
    'paymentmode_settings',
    {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false
      },
      paymentMethod: {
        type: Sequelize.STRING,
        allowNull: false
      },
      isDefault: {
        type: Sequelize.BOOLEAN,
        defaultValue: false
      },
      createdAt: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.NOW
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
      tableName: 'paymentmode_settings',
      underscored: true,
      schema: 'pos', 
    }
  );

  // PaymentModeSettings.association = (models) => {
  //   PaymentModeSettings.hasMany(models.donation_booking, {
  //     foreignKey: "paymentMode",
  //   });
  // };
  // PaymentModeSettings.association = (models) => {
  //   PaymentModeSettings.hasMany(models.prasadambooking, {
  //     foreignKey: 'payment_mode',
  //     as: 'bookings'
  //   });
  // };
  // PaymentModeSettings.association = (models) => {
  //   PaymentModeSettings.hasMany(models.ubayam_booking, {
  //     foreignKey: 'payment_mode',
  //     as: 'bookings'
  //   });
  // };

  return PaymentModeSettings;
};
