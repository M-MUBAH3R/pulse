const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const StatusView = sequelize.define('StatusView', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    statusId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    viewerId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
  }, {
    tableName: 'status_views',
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ['statusId', 'viewerId'],
      },
    ],
  });

  return StatusView;
};
