module.exports = (sequelize, DataTypes) => {
  const PaymentRefund = sequelize.define('PaymentRefund', {
    refundReference: {
      type: DataTypes.STRING,
      unique: true,
      allowNull: false
    },
    amount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false
    },
    reason: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    status: {
      type: DataTypes.ENUM('pending', 'processing', 'completed', 'failed'),
      defaultValue: 'pending',
      allowNull: false
    },
    refundMethod: {
      type: DataTypes.ENUM('original_payment', 'bank_transfer', 'cash', 'wallet'),
      defaultValue: 'original_payment',
      allowNull: false
    },
    gatewayRefundId: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Refund ID from payment gateway'
    },
    gatewayResponse: {
      type: DataTypes.JSON,
      allowNull: true
    },
    processedAt: {
      type: DataTypes.DATE,
      allowNull: true
    },
    failedAt: {
      type: DataTypes.DATE,
      allowNull: true
    },
    failureReason: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    approvedBy: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'Users',
        key: 'id'
      }
    },
    approvedAt: {
      type: DataTypes.DATE,
      allowNull: true
    }
  });

  PaymentRefund.associate = (models) => {
    PaymentRefund.belongsTo(models.Payment, {
      foreignKey: 'paymentId',
      as: 'payment',
      allowNull: false
    });

    PaymentRefund.belongsTo(models.User, {
      foreignKey: 'approvedBy',
      as: 'approver',
      allowNull: true
    });
  };

  return PaymentRefund;
};