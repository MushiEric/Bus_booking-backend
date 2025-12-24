module.exports = (sequelize, DataTypes) => {
  const Payment = sequelize.define('Payment', {
    paymentReference: {
      type: DataTypes.STRING,
      unique: true,
      allowNull: false
    },
    amount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false
    },
    currency: {
      type: DataTypes.STRING(3),
      defaultValue: 'TZS', // Tanzanian Shilling
      allowNull: false
    },
    paymentMethod: {
      type: DataTypes.ENUM(
        'cash', 
        'card', 
        'mobile_money', 
        'bank_transfer', 
        'wallet'
      ),
      allowNull: false
    },
    paymentProvider: {
      type: DataTypes.ENUM(
        'mpesa', 
        'tigopesa', 
        'airtelmoney', 
        'stripe', 
        'paypal', 
        'manual',
        'mock'
      ),
      allowNull: false
    },
    status: {
      type: DataTypes.ENUM(
        'pending', 
        'processing', 
        'completed', 
        'failed', 
        'cancelled', 
        'refunded',
        'partially_refunded'
      ),
      defaultValue: 'pending',
      allowNull: false
    },
    gatewayTransactionId: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Transaction ID from payment gateway'
    },
    gatewayResponse: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Full response from payment gateway'
    },
    customerPhone: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Phone number for mobile money payments'
    },
    customerEmail: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Email for payment confirmations'
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    paidAt: {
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
    refundedAmount: {
      type: DataTypes.DECIMAL(10, 2),
      defaultValue: 0.00,
      allowNull: false
    },
    refundedAt: {
      type: DataTypes.DATE,
      allowNull: true
    },
    refundReason: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    metadata: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Additional payment metadata'
    }
  });

  Payment.associate = (models) => {
    Payment.belongsTo(models.Booking, {
      foreignKey: 'bookingId',
      as: 'booking',
      allowNull: false
    });

    Payment.belongsTo(models.User, {
      foreignKey: 'userId',
      as: 'user',
      allowNull: true
    });

    Payment.hasMany(models.PaymentRefund, {
      foreignKey: 'paymentId',
      as: 'refunds'
    });
  };

  return Payment;
};