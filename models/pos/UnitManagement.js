module.exports = (db, Sequelize) => {
    const UnitMangement = db.define(
        "unit_management",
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
                type: Sequelize.TEXT,
                allowNull: false,
            },
            locationId: {
                type: Sequelize.INTEGER,
                allowNull: false,
            },
            isDeleted: {
                type: Sequelize.BOOLEAN,
                defaultValue: false,
            },
            createdBy: {
                type: Sequelize.INTEGER,
                allowNull: false,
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
            tableName: "unit_management",
            timestamps: true,
            schema: "pos",
        }
    );
    UnitMangement.association = (models) => {
        UnitMangement.belongsTo(models.Location, {
            foreignKey: 'locationId',
            as: 'location'
        });
        UnitMangement.belongsTo(models.users, {
            foreignKey: 'createdBy',
            as: 'creator'
        });
    }

    return UnitMangement;
};