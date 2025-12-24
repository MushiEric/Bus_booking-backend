const nodemailer = require('nodemailer');
const handlebars = require('handlebars');
const fs = require('fs').promises;
const path = require('path');

class EmailService {
  constructor() {
    this.transporter = null;
    this.templates = {};
    this.initializeTransporter();
  }

  // Initialize email transporter based on environment
  initializeTransporter() {
    const emailConfig = {
      development: {
        // Use Ethereal for development (fake SMTP)
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: {
          user: process.env.EMAIL_USER || 'ethereal.user@ethereal.email',
          pass: process.env.EMAIL_PASSWORD || 'ethereal.password'
        }
      },
      production: {
        // Use Gmail or other SMTP in production
        service: 'gmail',
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASSWORD // Use app password for Gmail
        }
      },
      mock: {
        // Mock transporter for testing
        jsonTransport: true
      }
    };

    const env = process.env.NODE_ENV || 'development';
    const config = emailConfig[env] || emailConfig.development;

    // For development/testing, use mock transporter
    if (env === 'development' || env === 'test') {
      this.transporter = nodemailer.createTransport({
        jsonTransport: true
      });
    } else {
      this.transporter = nodemailer.createTransporter(config);
    }
  }

  // Load and compile email template
  async loadTemplate(templateName) {
    if (this.templates[templateName]) {
      return this.templates[templateName];
    }

    try {
      const templatePath = path.join(__dirname, '..', 'templates', 'email', `${templateName}.hbs`);
      const templateSource = await fs.readFile(templatePath, 'utf8');
      const template = handlebars.compile(templateSource);
      this.templates[templateName] = template;
      return template;
    } catch (error) {
      console.error(`Failed to load template ${templateName}:`, error);
      // Return a basic template as fallback
      return handlebars.compile(`
        <div>
          <h2>{{subject}}</h2>
          <p>{{message}}</p>
        </div>
      `);
    }
  }

  // Send email with template
  async sendEmail({
    to,
    subject,
    templateName,
    templateData = {},
    priority = 'normal'
  }) {
    try {
      // Load template
      const template = await this.loadTemplate(templateName);
      
      // Render template with data
      const html = template({
        ...templateData,
        subject,
        companyName: 'Smart Bus Booking',
        year: new Date().getFullYear()
      });

      // Email options
      const mailOptions = {
        from: `"Smart Bus Booking" <${process.env.EMAIL_FROM || 'noreply@smartbusbooking.com'}>`,
        to,
        subject,
        html,
        priority: priority === 'urgent' ? 'high' : 'normal'
      };

      // Send email
      const result = await this.transporter.sendMail(mailOptions);
      
      console.log(`Email sent to ${to}: ${subject}`);
      if (process.env.NODE_ENV === 'development') {
        console.log('Email content:', result.message);
      }

      return {
        success: true,
        messageId: result.messageId,
        response: result.response || result.message
      };

    } catch (error) {
      console.error('Email sending error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Send plain email without template
  async sendPlainEmail({
    to,
    subject,
    text,
    html,
    priority = 'normal'
  }) {
    try {
      const mailOptions = {
        from: `"Smart Bus Booking" <${process.env.EMAIL_FROM || 'noreply@smartbusbooking.com'}>`,
        to,
        subject,
        text,
        html,
        priority: priority === 'urgent' ? 'high' : 'normal'
      };

      const result = await this.transporter.sendMail(mailOptions);
      
      console.log(`Plain email sent to ${to}: ${subject}`);
      
      return {
        success: true,
        messageId: result.messageId,
        response: result.response || result.message
      };

    } catch (error) {
      console.error('Plain email sending error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Verify email configuration
  async verifyConfiguration() {
    try {
      if (process.env.NODE_ENV === 'development') {
        return { success: true, message: 'Mock email service ready' };
      }
      
      await this.transporter.verify();
      return { success: true, message: 'Email service configured successfully' };
    } catch (error) {
      console.error('Email verification error:', error);
      return { success: false, error: error.message };
    }
  }
}

module.exports = EmailService;