import User from '../models/User.js';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

// Generate JWT token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '30d',
  });
};

// Register user
export const register = async (req, res) => {
  try {
    const { name, email, password, role, phone, address, organizationName, registrationNumber } = req.body;

    // Input validation
    if (!name || !email || !password || !role) {
      return res.status(400).json({
        message: 'Missing required fields',
        required: ['name', 'email', 'password', 'role']
      });
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: 'Invalid email format' });
    }

    // Password validation
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long' });
    }

    // Role validation
    const validRoles = ['donor', 'ngo', 'admin'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({
        message: 'Invalid role',
        validRoles
      });
    }

    // NGO specific validation
    if (role === 'ngo') {
      if (!organizationName || !registrationNumber) {
        return res.status(400).json({
          message: 'NGO registration requires organization name and registration number'
        });
      }
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ message: 'User with this email already exists' });
    }

    // Create user
    const userData = {
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      role,
      phone: phone?.trim(),
      address: address?.trim()
    };

    // Add NGO specific fields
    if (role === 'ngo') {
      userData.organizationName = organizationName.trim();
      userData.registrationNumber = registrationNumber.trim();
      userData.isApproved = false;
    }

    const user = await User.create(userData);

    // Generate token
    const token = generateToken(user._id);

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isApproved: user.isApproved
      }
    });
  } catch (error) {
    console.error('Registration error:', error);

    // Handle specific MongoDB errors
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return res.status(409).json({
        message: `${field} already exists`,
        field
      });
    }

    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        message: 'Validation failed',
        errors
      });
    }

    res.status(500).json({
      message: 'Registration failed',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// Login user
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Input validation
    if (!email || !password) {
      return res.status(400).json({
        message: 'Email and password are required'
      });
    }

    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: 'Invalid email format' });
    }

    // Find user
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Check password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Check if NGO is approved
    if (user.role === 'ngo' && !user.isApproved) {
      return res.status(403).json({
        message: 'Your NGO account is pending approval. Please contact admin.',
        status: 'pending_approval'
      });
    }

    // Generate token
    const token = generateToken(user._id);

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isApproved: user.isApproved,
        totalDonations: user.totalDonations || 0,
        totalReceived: user.totalReceived || 0,
        lastLogin: user.lastLogin
      }
    });
  } catch (error) {
    console.error('Login error:', error);

    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid user data' });
    }

    res.status(500).json({
      message: 'Login failed',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// Get current user
export const getMe = async (req, res) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({ message: 'User not authenticated' });
    }

    const user = await User.findById(req.user.id).select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isApproved: user.isApproved,
        phone: user.phone,
        address: user.address,
        organizationName: user.organizationName,
        registrationNumber: user.registrationNumber,
        totalDonations: user.totalDonations || 0,
        totalReceived: user.totalReceived || 0,
        createdAt: user.createdAt,
        lastLogin: user.lastLogin
      }
    });
  } catch (error) {
    console.error('Get user error:', error);

    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'Invalid user ID' });
    }

    res.status(500).json({
      message: 'Failed to get user',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// Create admin user
export const createAdminUser = async () => {
  try {
    // Check if database is connected
    if (!mongoose.connection.readyState) {
      console.log('⚠️  Database not connected, skipping admin user creation');
      return;
    }

    const adminEmail = process.env.ADMIN_EMAIL || 'admin@spareshare.com';
    const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';

    console.log('Checking for existing admin user...');
    const existingAdmin = await User.findOne({ email: adminEmail });
    if (existingAdmin) {
      console.log('✅ Admin user already exists:', adminEmail);
      return;
    }

    console.log('Creating admin user...');
    const admin = await User.create({
      name: 'System Admin',
      email: adminEmail,
      password: adminPassword,
      role: 'admin',
      isApproved: true,
      phone: '+1234567890',
      address: 'System Administrator'
    });

    console.log('✅ Admin user created successfully:', adminEmail);
    console.log('🔑 Admin login credentials:');
    console.log('   Email:', adminEmail);
    console.log('   Password:', adminPassword);
  } catch (error) {
    console.error('❌ Error creating admin user:', error.message);

    if (error.code === 11000) {
      console.log('ℹ️  Admin user already exists (duplicate key)');
    } else if (error.name === 'ValidationError') {
      console.error('Validation errors:', Object.values(error.errors).map(e => e.message));
    }
  }
};