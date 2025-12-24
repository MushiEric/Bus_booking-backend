class SMSService {
  constructor() {
    this.providers = {
      twilio: new TwilioProvider(),
      africastalking: new AfricasTalkingProvider(),
      mock: new MockSMSProvider()
    };
    
    this.defaultProvider = process.env.SMS_PROVIDER || 'mock';
  }

  // Send SMS using configured provider
  async sendSMS({
    to,
    message,
    provider = this.defaultProvider,
    priority = 'normal'
  }) {
    try {
      if (!this.providers[provider]) {
        throw new Error(`SMS provider ${provider} not configured`);
      }

      const result = await this.providers[provider].sendSMS({
        to: this.formatPhoneNumber(to),
        message: this.truncateMessage(message),
        priority
      });

      console.log(`SMS sent to ${to} via ${provider}`);
      
      return {
        success: true,
        provider,
        messageId: result.messageId,
        response: result.response
      };

    } catch (error) {
      console.error('SMS sending error:', error);
      return {
        success: false,
        error: error.message,
        provider
      };
    }
  }

  // Format phone number to international format
  formatPhoneNumber(phoneNumber) {
    // Remove all non-digits
    let cleaned = phoneNumber.replace(/\D/g, '');
    
    // Add country code for Tanzania if not present
    if (cleaned.startsWith('0')) {
      cleaned = '255' + cleaned.substring(1);
    } else if (!cleaned.startsWith('255')) {
      cleaned = '255' + cleaned;
    }
    
    return '+' + cleaned;
  }

  // Truncate message to SMS limits (160 characters for single SMS)
  truncateMessage(message, maxLength = 160) {
    if (message.length <= maxLength) {
      return message;
    }
    
    return message.substring(0, maxLength - 3) + '...';
  }

  // Get delivery status
  async getDeliveryStatus(messageId, provider = this.defaultProvider) {
    try {
      if (!this.providers[provider]) {
        throw new Error(`SMS provider ${provider} not configured`);
      }

      return await this.providers[provider].getDeliveryStatus(messageId);
    } catch (error) {
      console.error('SMS status check error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }
}

// Base SMS Provider Class
class BaseSMSProvider {
  async sendSMS(smsData) {
    throw new Error('sendSMS method must be implemented');
  }

  async getDeliveryStatus(messageId) {
    throw new Error('getDeliveryStatus method must be implemented');
  }

  generateMessageId() {
    return 'SMS' + Date.now().toString(36) + Math.random().toString(36).substring(2);
  }
}

// Mock SMS Provider for Development
class MockSMSProvider extends BaseSMSProvider {
  constructor() {
    super();
    this.sentMessages = new Map();
  }

  async sendSMS({ to, message, priority }) {
    // Simulate sending delay
    await new Promise(resolve => setTimeout(resolve, 1000));

    const messageId = this.generateMessageId();
    
    // Simulate delivery success (95% success rate)
    const isDelivered = Math.random() > 0.05;
    
    this.sentMessages.set(messageId, {
      to,
      message,
      status: isDelivered ? 'delivered' : 'failed',
      sentAt: new Date(),
      deliveredAt: isDelivered ? new Date() : null
    });

    if (!isDelivered) {
      throw new Error('SMS delivery failed (mock)');
    }

    console.log(`[MOCK SMS] To: ${to}, Message: ${message}`);

    return {
      messageId,
      response: {
        status: 'sent',
        provider: 'mock',
        cost: 0.05 // Mock cost in USD
      }
    };
  }

  async getDeliveryStatus(messageId) {
    const message = this.sentMessages.get(messageId);
    
    if (!message) {
      return {
        success: false,
        error: 'Message not found'
      };
    }

    return {
      success: true,
      status: message.status,
      sentAt: message.sentAt,
      deliveredAt: message.deliveredAt
    };
  }
}

// Twilio SMS Provider (Mock Implementation)
class TwilioProvider extends BaseSMSProvider {
  constructor() {
    super();
    this.accountSid = process.env.TWILIO_ACCOUNT_SID;
    this.authToken = process.env.TWILIO_AUTH_TOKEN;
    this.fromNumber = process.env.TWILIO_FROM_NUMBER;
  }

  async sendSMS({ to, message }) {
    // In production, use actual Twilio SDK
    console.log(`[TWILIO MOCK] Sending SMS to ${to}: ${message}`);
    
    // Simulate Twilio API call
    await new Promise(resolve => setTimeout(resolve, 1500));

    const messageId = 'SM' + this.generateMessageId();

    return {
      messageId,
      response: {
        sid: messageId,
        status: 'queued',
        to,
        from: this.fromNumber,
        body: message
      }
    };
  }

  async getDeliveryStatus(messageId) {
    // Mock Twilio status check
    await new Promise(resolve => setTimeout(resolve, 500));
    
    return {
      success: true,
      status: 'delivered',
      dateCreated: new Date(),
      dateUpdated: new Date()
    };
  }
}

// Africa's Talking SMS Provider (Mock Implementation)
class AfricasTalkingProvider extends BaseSMSProvider {
  constructor() {
    super();
    this.apiKey = process.env.AFRICAS_TALKING_API_KEY;
    this.username = process.env.AFRICAS_TALKING_USERNAME;
  }

  async sendSMS({ to, message }) {
    console.log(`[AFRICA'S TALKING MOCK] Sending SMS to ${to}: ${message}`);
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 2000));

    const messageId = 'AT' + this.generateMessageId();

    return {
      messageId,
      response: {
        MessageId: messageId,
        Status: 'Success',
        Recipient: to,
        Cost: 'KES 1.00'
      }
    };
  }

  async getDeliveryStatus(messageId) {
    await new Promise(resolve => setTimeout(resolve, 700));
    
    return {
      success: true,
      status: 'delivered',
      cost: 'KES 1.00',
      networkCode: 63902 // Safaricom Kenya
    };
  }
}

module.exports = SMSService;