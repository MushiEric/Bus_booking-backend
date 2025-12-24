module.exports = (sequelize, DataTypes) => {
  const Notification = sequelize.define('Notification', {
    type: {
      type: DataTypes.ENUM(
        'email', 
        'sms', 
        'push', 
        'in_app'
      ),
      allowNull: false
    },
    category: {
      type: DataTypes.ENUM(
        'booking_confirmation',
        'payment_confirmation', 
        'payment_reminder',
        'trip_reminder',
        'cancellation_notice',
        'refund_notice',
        'trip_update',
        'promotional'
      ),
      allowNull: false
    },
    recipient: {
      type: DataTypes.STRING,
      allowNull: false,
      comment: 'Email address or phone number'
    },
    subject: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Email subject or SMS title'
    },
    message: {
      type: DataTypes.TEXT,
      allowNull: false,
      comment: 'Email body or SMS content'
    },
    templateName: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'Template used for this notification'
    },
    templateData: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Data used to render the template'
    },
    status: {
      type: DataTypes.ENUM(
        'pending',
        'sent', 
        'delivered',
        'failed',
        'bounced',
        'cancelled'
      ),
      defaultValue: 'pending',
      allowNull: false
    },
    sentAt: {
      type: DataTypes.DATE,
      allowNull: true
    },
    deliveredAt: {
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
    providerId: {
      type: DataTypes.STRING,
      allowNull: true,
      comment: 'ID from email/SMS provider'
    },
    providerResponse: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Full response from provider'
    },
    scheduledFor: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: 'When notification should be sent'
    },
    priority: {
      type: DataTypes.ENUM('low', 'normal', 'high', 'urgent'),
      defaultValue: 'normal',
      allowNull: false
    },
    retryCount: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      allowNull: false
    },
    maxRetries: {
      type: DataTypes.INTEGER,
      defaultValue: 3,
      allowNull: false
    },
    metadata: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Additional notification metadata'
    }
  });

  Notification.associate = (models) => {
    Notification.belongsTo(models.User, {
      foreignKey: 'userId',
      as: 'user',
      allowNull: true
    });

    Notification.belongsTo(models.Booking, {
      foreignKey: 'bookingId',
      as: 'booking',
      allowNull: true
    });

    Notification.belongsTo(models.Payment, {
      foreignKey: 'paymentId',
      as: 'payment',
      allowNull: true
    });
  };

  return Notification;
};