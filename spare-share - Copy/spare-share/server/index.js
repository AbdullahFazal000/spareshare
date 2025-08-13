import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.js';
import donationRoutes from './routes/donations.js';
import ngoRoutes from './routes/ngos.js';
import adminRoutes from './routes/admin.js';
import { createAdminUser } from './controllers/auth.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/donations', donationRoutes);
app.use('/api/ngos', ngoRoutes);
app.use('/api/admin', adminRoutes);

// MongoDB Connection with enhanced error handling
const connectDB = async () => {
  try {
    const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/spareshare';
    console.log('Attempting to connect to MongoDB...');

    // Log connection type (but hide credentials)
    if (mongoURI.includes('mongodb+srv://')) {
      console.log('🌐 Using MongoDB Atlas (cloud) connection');
    } else {
      console.log('🏠 Using local MongoDB connection');
    }

    // Validate connection string format
    if (!mongoURI.startsWith('mongodb://') && !mongoURI.startsWith('mongodb+srv://')) {
      throw new Error('Invalid MongoDB connection string format');
    }

    const conn = await mongoose.connect(mongoURI, {
      serverSelectionTimeoutMS: 10000, // Timeout after 10s instead of 30s
      socketTimeoutMS: 45000, // Close sockets after 45s of inactivity
      maxPoolSize: 10, // Maintain up to 10 socket connections
      retryWrites: true,
      w: 'majority'
    });

    console.log(`Connected to MongoDB: ${conn.connection.host}`);

    // Create admin user after successful connection
    try {
      await createAdminUser();
    } catch (adminError) {
      console.error('Error creating admin user:', adminError.message);
    }

  } catch (error) {
    console.error('MongoDB connection error:', error.message);

    // Provide specific error messages
    if (error.message.includes('ECONNREFUSED')) {
      console.error('❌ MongoDB server is not running or not accessible');
      console.error('💡 Solutions:');
      console.error('   1. Start MongoDB locally: mongod');
      console.error('   2. Check if MongoDB Atlas connection string is correct');
      console.error('   3. Verify network connectivity');
    } else if (error.message.includes('authentication failed')) {
      console.error('❌ MongoDB authentication failed');
      console.error('💡 Check your username and password in the connection string');
    } else if (error.message.includes('ServerSelectionTimeoutError')) {
      console.error('❌ MongoDB server selection timeout');
      console.error('💡 Check if MongoDB Atlas IP whitelist includes your IP');
    }

    // Don't exit the process, allow the app to run without DB for now
    console.log('⚠️  Server will continue running without database connection');
  }
};

// Handle MongoDB connection events
mongoose.connection.on('connected', () => {
  console.log('✅ Mongoose connected to MongoDB');
});

mongoose.connection.on('error', (err) => {
  console.error('❌ Mongoose connection error:', err.message);
});

mongoose.connection.on('disconnected', () => {
  console.log('⚠️  Mongoose disconnected from MongoDB');
});

// Graceful shutdown
process.on('SIGINT', async () => {
  try {
    await mongoose.connection.close();
    console.log('MongoDB connection closed through app termination');
    process.exit(0);
  } catch (error) {
    console.error('Error during graceful shutdown:', error);
    process.exit(1);
  }
});

// Connect to database
connectDB();

// Basic route
app.get('/', (req, res) => {
  res.json({
    message: 'SpareShare API is running!',
    status: 'healthy',
    timestamp: new Date().toISOString()
  });
});

// Health check route with database status
app.get('/health', (req, res) => {
  const dbStatus = mongoose.connection.readyState;
  const dbStates = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting'
  };

  res.json({
    status: 'ok',
    database: {
      status: dbStates[dbStatus] || 'unknown',
      connected: dbStatus === 1
    },
    timestamp: new Date().toISOString()
  });
});

// Database connection check middleware
const checkDBConnection = (req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      error: 'Database connection unavailable',
      message: 'Please try again later'
    });
  }
  next();
};

// Apply database check to API routes that need database
app.use('/api', checkDBConnection);

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Route not found',
    message: `Cannot ${req.method} ${req.originalUrl}`
  });
});

// Global error handling middleware
app.use((err, req, res, next) => {
  console.error('Error occurred:', {
    message: err.message,
    stack: err.stack,
    url: req.originalUrl,
    method: req.method,
    timestamp: new Date().toISOString()
  });

  // Handle specific error types
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      error: 'Validation Error',
      message: err.message,
      details: err.errors
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      error: 'Invalid ID format',
      message: 'The provided ID is not valid'
    });
  }

  if (err.code === 11000) {
    return res.status(409).json({
      error: 'Duplicate entry',
      message: 'A record with this information already exists'
    });
  }

  // Default error response
  res.status(err.status || 500).json({
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'production'
      ? 'Something went wrong!'
      : err.message
  });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});