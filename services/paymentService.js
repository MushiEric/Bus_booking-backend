// Mock payment service implementations
// In production, these would integrate with real payment gateways

class PaymentService {
  constructor() {
    this.providers = {
      mpesa: new MPesaService(),
      tigopesa: new TigoPesaService(),
      airtelmoney: new AirtelMoneyService(),
      stripe: new StripeService(),
      paypal: new PayPalService(),
      mock: new MockPaymentService()
    };
  }

  async processPayment(paymentData) {
    const { paymentProvider } = paymentData;
    
    if (!this.providers[paymentProvider]) {
      throw new Error(`Payment provider ${paymentProvider} not supported`);
    }

    return await this.providers[paymentProvider].processPayment(paymentData);
  }

  async checkPaymentStatus(paymentReference, provider) {
    if (!this.providers[provider]) {
      throw new Error(`Payment provider ${provider} not supported`);
    }

    return await this.providers[provider].checkPaymentStatus(paymentReference);
  }

  async processRefund(refundData) {
    const { paymentProvider } = refundData;
    
    if (!this.providers[paymentProvider]) {
      throw new Error(`Payment provider ${paymentProvider} not supported`);
    }

    return await this.providers[paymentProvider].processRefund(refundData);
  }
}

// Base Payment Provider Class
class BasePaymentProvider {
  async processPayment(paymentData) {
    throw new Error('processPayment method must be implemented');
  }

  async checkPaymentStatus(paymentReference) {
    throw new Error('checkPaymentStatus method must be implemented');
  }

  async processRefund(refundData) {
    throw new Error('processRefund method must be implemented');
  }

  generateTransactionId() {
    return 'TXN' + Date.now().toString(36) + Math.random().toString(36).substring(2);
  }

  generateRefundId() {
    return 'REF' + Date.now().toString(36) + Math.random().toString(36).substring(2);
  }
}

// Mock Payment Service for Testing
class MockPaymentService extends BasePaymentProvider {
  async processPayment(paymentData) {
    const { amount, customerPhone, description } = paymentData;
    
    // Simulate processing delay
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Mock success/failure logic (90% success rate)
    const isSuccess = Math.random() > 0.1;
    
    if (isSuccess) {
      return {
        success: true,
        transactionId: this.generateTransactionId(),
        status: 'completed',
        gatewayResponse: {
          code: '0',
          message: 'Payment successful',
          timestamp: new Date().toISOString(),
          amount: amount,
          phone: customerPhone
        }
      };
    } else {
      return {
        success: false,
        status: 'failed',
        error: 'Insufficient funds',
        gatewayResponse: {
          code: '1001',
          message: 'Payment failed - Insufficient funds',
          timestamp: new Date().toISOString()
        }
      };
    }
  }

  async checkPaymentStatus(paymentReference) {
    // Simulate status check
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    return {
      status: 'completed',
      transactionId: this.generateTransactionId(),
      timestamp: new Date().toISOString()
    };
  }

  async processRefund(refundData) {
    const { amount, originalTransactionId } = refundData;
    
    // Simulate refund processing
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    return {
      success: true,
      refundId: this.generateRefundId(),
      status: 'completed',
      amount: amount,
      gatewayResponse: {
        code: '0',
        message: 'Refund processed successfully',
        timestamp: new Date().toISOString(),
        originalTransactionId
      }
    };
  }
}

// M-Pesa Service (Mock Implementation)
class MPesaService extends BasePaymentProvider {
  async processPayment(paymentData) {
    const { amount, customerPhone, description } = paymentData;
    
    console.log(`Processing M-Pesa payment: ${amount} TZS from ${customerPhone}`);
    
    // Mock M-Pesa API call
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    // Simulate M-Pesa response
    return {
      success: true,
      transactionId: 'MP' + this.generateTransactionId(),
      status: 'processing', // M-Pesa payments are typically async
      gatewayResponse: {
        ConversationID: 'AG_' + Date.now(),
        OriginatorConversationID: 'OC_' + Date.now(),
        ResponseCode: '0',
        ResponseDescription: 'Accept the service request successfully.',
        timestamp: new Date().toISOString()
      }
    };
  }

  async checkPaymentStatus(paymentReference) {
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    return {
      status: 'completed',
      transactionId: paymentReference,
      timestamp: new Date().toISOString(),
      gatewayResponse: {
        ResultCode: '0',
        ResultDesc: 'The service request is processed successfully.'
      }
    };
  }

  async processRefund(refundData) {
    const { amount } = refundData;
    
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    return {
      success: true,
      refundId: 'MPR' + this.generateRefundId(),
      status: 'processing',
      amount: amount,
      gatewayResponse: {
        ResponseCode: '0',
        ResponseDescription: 'Refund request accepted',
        timestamp: new Date().toISOString()
      }
    };
  }
}

// Tigo Pesa Service (Mock Implementation)
class TigoPesaService extends BasePaymentProvider {
  async processPayment(paymentData) {
    const { amount, customerPhone } = paymentData;
    
    console.log(`Processing Tigo Pesa payment: ${amount} TZS from ${customerPhone}`);
    
    await new Promise(resolve => setTimeout(resolve, 2500));
    
    return {
      success: true,
      transactionId: 'TP' + this.generateTransactionId(),
      status: 'completed',
      gatewayResponse: {
        status: 'SUCCESS',
        message: 'Payment processed successfully',
        transactionId: 'TP' + Date.now(),
        timestamp: new Date().toISOString()
      }
    };
  }

  async checkPaymentStatus(paymentReference) {
    await new Promise(resolve => setTimeout(resolve, 800));
    
    return {
      status: 'completed',
      transactionId: paymentReference,
      timestamp: new Date().toISOString()
    };
  }

  async processRefund(refundData) {
    const { amount } = refundData;
    
    await new Promise(resolve => setTimeout(resolve, 1800));
    
    return {
      success: true,
      refundId: 'TPR' + this.generateRefundId(),
      status: 'completed',
      amount: amount,
      gatewayResponse: {
        status: 'SUCCESS',
        message: 'Refund processed',
        timestamp: new Date().toISOString()
      }
    };
  }
}

// Airtel Money Service (Mock Implementation)
class AirtelMoneyService extends BasePaymentProvider {
  async processPayment(paymentData) {
    const { amount, customerPhone } = paymentData;
    
    console.log(`Processing Airtel Money payment: ${amount} TZS from ${customerPhone}`);
    
    await new Promise(resolve => setTimeout(resolve, 2200));
    
    return {
      success: true,
      transactionId: 'AM' + this.generateTransactionId(),
      status: 'completed',
      gatewayResponse: {
        result_code: '0',
        result_description: 'Success',
        transaction_id: 'AM' + Date.now(),
        timestamp: new Date().toISOString()
      }
    };
  }

  async checkPaymentStatus(paymentReference) {
    return {
      status: 'completed',
      transactionId: paymentReference,
      timestamp: new Date().toISOString()
    };
  }

  async processRefund(refundData) {
    const { amount } = refundData;
    
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    return {
      success: true,
      refundId: 'AMR' + this.generateRefundId(),
      status: 'completed',
      amount: amount
    };
  }
}

// Stripe Service (Mock Implementation)
class StripeService extends BasePaymentProvider {
  async processPayment(paymentData) {
    const { amount, customerEmail, paymentMethodId } = paymentData;
    
    console.log(`Processing Stripe payment: ${amount} USD for ${customerEmail}`);
    
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    return {
      success: true,
      transactionId: 'pi_' + this.generateTransactionId(),
      status: 'completed',
      gatewayResponse: {
        id: 'pi_' + Date.now(),
        object: 'payment_intent',
        status: 'succeeded',
        amount: amount * 100, // Stripe uses cents
        currency: 'usd',
        created: Math.floor(Date.now() / 1000)
      }
    };
  }

  async checkPaymentStatus(paymentReference) {
    return {
      status: 'completed',
      transactionId: paymentReference,
      timestamp: new Date().toISOString()
    };
  }

  async processRefund(refundData) {
    const { amount } = refundData;
    
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    return {
      success: true,
      refundId: 're_' + this.generateRefundId(),
      status: 'completed',
      amount: amount,
      gatewayResponse: {
        id: 're_' + Date.now(),
        object: 'refund',
        status: 'succeeded',
        amount: amount * 100
      }
    };
  }
}

// PayPal Service (Mock Implementation)
class PayPalService extends BasePaymentProvider {
  async processPayment(paymentData) {
    const { amount, customerEmail } = paymentData;
    
    console.log(`Processing PayPal payment: ${amount} USD for ${customerEmail}`);
    
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    return {
      success: true,
      transactionId: 'PAY-' + this.generateTransactionId(),
      status: 'completed',
      gatewayResponse: {
        id: 'PAY-' + Date.now(),
        state: 'approved',
        intent: 'sale',
        create_time: new Date().toISOString()
      }
    };
  }

  async checkPaymentStatus(paymentReference) {
    return {
      status: 'completed',
      transactionId: paymentReference,
      timestamp: new Date().toISOString()
    };
  }

  async processRefund(refundData) {
    const { amount } = refundData;
    
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    return {
      success: true,
      refundId: 'PP-REF-' + this.generateRefundId(),
      status: 'completed',
      amount: amount
    };
  }
}

module.exports = PaymentService;