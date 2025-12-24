const { Operator, User, Role } = require('../models');
const { Op } = require('sequelize');
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');

// Generate JWT Token
const generateToken = (userId, email, role) => {
  const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this-in-production';
  const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';
  
  return jwt.sign(
    { 
      id: userId, 
      email: email, 
      role: role 
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
};

// Operator company profile creation (protected endpoint - requires authentication)
exports.registerOperator = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const userId = req.user.id; // From authenticated token
    const userEmail = req.user.email;
    const userRole = req.user.role;

    // Verify user has operator role
    if (userRole !== 'operator') {
      return res.status(403).json({
        success: false,
        message: 'Only users with operator role can create operator profiles'
      });
    }

    // Check if user already has an operator profile
    const existingOperator = await Operator.findOne({
      where: { userId }
    });

    if (existingOperator) {
      return res.status(409).json({
        success: false,
        message: 'User already has an operator profile'
      });
    }

    const {
      company_name,
      license_number,
      operator_email,
      contact_phone,
      office_address,
      tinNumber,
      operatingRegions
    } = req.body;

    // Check if operator details already exist (prevent duplicates)
    const duplicateOperator = await Operator.findOne({
      where: {
        [Op.or]: [
          { license_number },
          { tinNumber },
          { operator_email }
        ]
      }
    });

    if (duplicateOperator) {
      return res.status(409).json({
        success: false,
        message: 'Operator with this license number, TIN, or operator email already exists'
      });
    }

    // Create operator profile
    const newOperator = await Operator.create({
      userId,
      company_name,
      license_number,
      email: userEmail, // Keep user's email for backward compatibility
      operator_email: operator_email || userEmail,
      contact_phone,
      office_address,
      tinNumber,
      operatingRegions: Array.isArray(operatingRegions) ? operatingRegions : [],
      status: 'pending', // Operators start as pending until admin verification
      verifiedAt: null
    });

    // Fetch user details to include in response
    const user = await User.findByPk(userId, {
      attributes: { exclude: ['password'] },
      include: [{
        model: Role,
        as: 'userRole',
        attributes: ['id', 'name']
      }]
    });

    // Prepare response
    const operatorResponse = {
      id: newOperator.id,
      company_name: newOperator.company_name,
      license_number: newOperator.license_number,
      operator_email: newOperator.operator_email,
      contact_phone: newOperator.contact_phone,
      office_address: newOperator.office_address,
      tinNumber: newOperator.tinNumber,
      operatingRegions: newOperator.operatingRegions,
      status: newOperator.status,
      createdAt: newOperator.createdAt
    };

    const userResponse = {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone,
      role: user.userRole ? user.userRole.name : 'operator',
      isActive: user.isActive
    };

    res.status(201).json({
      success: true,
      message: 'Operator profile created successfully. Your account is pending admin verification.',
      data: {
        user: userResponse,
        operator: operatorResponse
      }
    });

  } catch (error) {
    console.error('Operator profile creation error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error during operator profile creation',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Admin creates operator account (protected - admin only)
exports.createOperatorAccount = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const {
      companyName,
      businessLicense,
      email,
      contactPhone,
      contactAddress,
      operatingRegions
    } = req.body;

    // Check if operator already exists
    const existingOperator = await Operator.findOne({
      where: {
        [Op.or]: [
          { email },
          { businessLicense }
        ]
      }
    });

    if (existingOperator) {
      return res.status(409).json({
        success: false,
        message: 'Operator with this email or business license already exists'
      });
    }

    // Generate invitation token
    const invitationToken = crypto.randomBytes(32).toString('hex');
    const invitationExpires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    // Create operator with pending status and invitation token
    const operator = await Operator.create({
      companyName,
      businessLicense,
      email,
      password: null, // Will be set during registration completion
      contactPhone,
      contactAddress,
      operatingRegions: operatingRegions || [],
      status: 'pending',
      invitationToken,
      invitationExpires
    });

    // Remove sensitive data from response
    const operatorResponse = operator.toJSON();
    delete operatorResponse.password;

    res.status(201).json({
      success: true,
      message: 'Operator account created successfully. Invitation sent.',
      data: { 
        operator: operatorResponse,
        invitationToken // Include this for admin to send to operator
      }
    });

  } catch (error) {
    console.error('Create operator account error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Operator completes registration using invitation token (public)
exports.completeRegistration = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { invitationToken, password, confirmPassword } = req.body;

    // Validate passwords match
    if (password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Passwords do not match'
      });
    }

    // Find operator by invitation token
    const operator = await Operator.findOne({
      where: {
        invitationToken,
        invitationExpires: {
          [Op.gt]: new Date()
        },
        status: 'pending'
      }
    });

    if (!operator) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired invitation token'
      });
    }

    // Complete registration
    await operator.update({
      password,
      status: 'active', // Automatically activate after registration completion
      invitationToken: null,
      invitationExpires: null,
      verifiedAt: new Date()
    });

    // Remove password from response
    const operatorResponse = operator.toJSON();
    delete operatorResponse.password;

    res.json({
      success: true,
      message: 'Registration completed successfully. You can now login.',
      data: { operator: operatorResponse }
    });

  } catch (error) {
    console.error('Complete registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Operator login
exports.login = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { email, password } = req.body;

    // Find operator
    const operator = await Operator.findOne({
      where: { email }
    });

    if (!operator || !(await operator.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Check if operator is active
    if (operator.status !== 'active') {
      return res.status(403).json({
        success: false,
        message: `Account is ${operator.status}. Please contact admin.`
      });
    }

    // Update last login
    await operator.updateLastLogin();

    // Generate JWT token
    const token = jwt.sign(
      {
        id: operator.id,
        email: operator.email,
        role: 'operator',
        companyName: operator.companyName
      },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );

    // Remove password from response
    const operatorResponse = operator.toJSON();
    delete operatorResponse.password;

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        operator: operatorResponse,
        token,
        expiresIn: process.env.JWT_EXPIRES_IN || '24h'
      }
    });

  } catch (error) {
    console.error('Operator login error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Get operator profile
exports.getProfile = async (req, res) => {
  try {
    const operator = await Operator.findByPk(req.user.id, {
      attributes: { exclude: ['password'] },
      include: [
        {
          model: req.app.locals.db.Bus,
          as: 'buses',
          attributes: ['id', 'name', 'licensePlate', 'capacity']
        }
      ]
    });

    if (!operator) {
      return res.status(404).json({
        success: false,
        message: 'Operator not found'
      });
    }

    res.json({
      success: true,
      data: { operator }
    });

  } catch (error) {
    console.error('Get operator profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Update operator profile
exports.updateProfile = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const {
      companyName,
      contactPhone,
      contactAddress
    } = req.body;

    const operator = await Operator.findByPk(req.user.id);

    if (!operator) {
      return res.status(404).json({
        success: false,
        message: 'Operator not found'
      });
    }

    // Update allowed fields
    await operator.update({
      companyName: companyName || operator.companyName,
      contactPhone: contactPhone || operator.contactPhone,
      contactAddress: contactAddress || operator.contactAddress
    });

    // Return updated operator without password
    const operatorResponse = operator.toJSON();
    delete operatorResponse.password;

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: { operator: operatorResponse }
    });

  } catch (error) {
    console.error('Update operator profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Change password
exports.changePassword = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { currentPassword, newPassword } = req.body;

    const operator = await Operator.findByPk(req.user.id);

    if (!operator) {
      return res.status(404).json({
        success: false,
        message: 'Operator not found'
      });
    }

    // Verify current password
    if (!(await operator.comparePassword(currentPassword))) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect'
      });
    }

    // Update password
    await operator.update({ password: newPassword });

    res.json({
      success: true,
      message: 'Password changed successfully'
    });

  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Admin gets all operators (protected - admin only)
exports.getAllOperators = async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const offset = (page - 1) * limit;

    const whereClause = {};
    if (status) {
      whereClause.status = status;
    }

    const operators = await Operator.findAndCountAll({
      where: whereClause,
      attributes: { exclude: ['password', 'invitationToken'] },
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['createdAt', 'DESC']]
    });

    res.json({
      success: true,
      data: {
        operators: operators.rows,
        pagination: {
          total: operators.count,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(operators.count / limit)
        }
      }
    });

  } catch (error) {
    console.error('Get all operators error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

// Admin updates operator status (protected - admin only)
exports.updateOperatorStatus = async (req, res) => {
  try {
    const { operatorId } = req.params;
    const { status } = req.body;

    const validStatuses = ['pending', 'active', 'suspended', 'inactive'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status. Must be one of: ' + validStatuses.join(', ')
      });
    }

    const operator = await Operator.findByPk(operatorId);

    if (!operator) {
      return res.status(404).json({
        success: false,
        message: 'Operator not found'
      });
    }

    await operator.update({
      status,
      verifiedAt: status === 'active' ? new Date() : operator.verifiedAt
    });

    const operatorResponse = operator.toJSON();
    delete operatorResponse.password;
    delete operatorResponse.invitationToken;

    res.json({
      success: true,
      message: `Operator status updated to ${status}`,
      data: { operator: operatorResponse }
    });

  } catch (error) {
    console.error('Update operator status error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};