const dotenv = require('dotenv');
dotenv.config();

const { existsSync } = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const mongoSanitize = require('express-mongo-sanitize');
const mongoose = require('mongoose');
const rateLimit = require('express-rate-limit');
const { validateEnvironment } = require('./config/env');
const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');
const csrfProtection = require('./middleware/csrfProtection');

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const animalRoutes = require('./routes/animals');
const inventoryRoutes = require('./routes/inventory');
const orderRoutes = require('./routes/orders');
const expenseRoutes = require('./routes/expenses');
const vendorRoutes = require('./routes/vendors');
const transactionRoutes = require('./routes/transactions');
const reportRoutes = require('./routes/reports');
const productRoutes = require('./routes/products');

const cookieParser = require('cookie-parser');

const { allowedOrigins, isProduction } = validateEnvironment();
const app = express();

app.disable('x-powered-by');
app.use(cookieParser());

if (process.env.TRUST_PROXY === 'true') {
  app.set('trust proxy', 1);
}

app.use(
  helmet({
    crossOriginOpenerPolicy: {
      policy: 'same-origin-allow-popups',
    },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        baseUri: ["'self'"],
        fontSrc: ["'self'", 'https:', 'data:'],
        formAction: ["'self'"],
        frameAncestors: ["'self'"],
        frameSrc: [
          "'self'",
          'https://accounts.google.com',
          'https://www.google.com',
          'https://maps.google.com',
        ],
        imgSrc: ["'self'", 'data:', 'https:'],
        objectSrc: ["'none'"],
        scriptSrc: ["'self'", 'https://accounts.google.com'],
        scriptSrcAttr: ["'none'"],
        styleSrc: ["'self'", 'https:', "'unsafe-inline'"],
        upgradeInsecureRequests: [],
      },
    },
  })
);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (!isProduction && allowedOrigins.length === 0) return callback(null, true);
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(Object.assign(new Error('Origin is not allowed by CORS'), { statusCode: 403 }));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Session-Scope', 'X-CSRF-Token'],
    credentials: true,
    optionsSuccessStatus: 204,
  })
);

app.use(express.json({ limit: '4mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(mongoSanitize({ replaceWith: '_' }));
app.use(csrfProtection);

const getMongoErrorDetails = () => {
  if (!lastMongoError) return null;

  const message = String(lastMongoError.message || 'MongoDB connection failed')
    .replace(/mongodb(?:\+srv)?:\/\/[^@\s]+@/gi, 'mongodb://<credentials>@');

  return {
    name: lastMongoError.name,
    message,
    code: lastMongoError.code || lastMongoError.reason?.code || undefined,
  };
};

app.get('/api', (req, res) => {
  res.json({ message: 'Dairy Farm API is running...' });
});

app.get('/api/health', (req, res) => {
  const databaseStates = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  const database = databaseStates[mongoose.connection.readyState] || 'unknown';

  res.status(database === 'connected' ? 200 : 503).json({
    status: database === 'connected' ? 'ok' : 'degraded',
    database,
    mongoError: database === 'connected' ? undefined : getMongoErrorDetails(),
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number.parseInt(process.env.API_RATE_LIMIT_MAX || '600', 10),
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => req.path === '/health',
  message: { message: 'Too many requests. Please try again shortly.' },
});

app.use('/api', apiLimiter);

app.use((req, res, next) => {
  const publicApiPaths = new Set(['/api', '/api/health', '/api/auth/csrf-token']);

  if (!req.path.startsWith('/api') || publicApiPaths.has(req.path)) {
    return next();
  }

  return requireDatabase(req, res, next);
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/animals', animalRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/vendors', vendorRoutes);
app.use('/api/sales', transactionRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/products', productRoutes);
app.use('/api/order-items', require('./routes/orderItems'));
app.use('/api/expense-categories', require('./routes/expenseCategories'));
app.use('/api/breeds', require('./routes/breeds'));
app.use('/api/health-records', require('./routes/healthRecords'));
app.use('/api/vaccinations', require('./routes/vaccinations'));
app.use('/api/payments', require('./routes/payments'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/activity-logs', require('./routes/activityLogs'));
app.use('/api/branches', require('./routes/branches'));
app.use('/api/salaries', require('./routes/salaries'));
app.use('/api/attendance', require('./routes/attendance'));
app.use('/api/feedback', require('./routes/feedback'));
app.use('/api/product-categories', require('./routes/productCategories'));
app.use('/api/deliveries', require('./routes/deliveries'));
app.use('/api/customer-profiles', require('./routes/customerProfiles'));
app.use('/api/employees', require('./routes/employees'));
app.use('/api/contact', require('./routes/contactMessages'));
app.use('/api/website-content', require('./routes/websiteContent'));

const storefrontPath = path.join(__dirname, 'public');
const storefrontIndex = path.join(storefrontPath, 'index.html');

if (existsSync(storefrontIndex)) {
  app.use(express.static(storefrontPath, {
    index: false,
    etag: true,
    setHeaders: (res, filePath) => {
      const fileName = path.basename(filePath);
      const isHashedAsset = /-[A-Za-z0-9_-]{8,}\.(?:js|css)$/i.test(fileName);
      const isImage = /\.(?:avif|webp|png|jpe?g|gif|svg|ico)$/i.test(fileName);

      if (isHashedAsset) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      } else if (isImage) {
        res.setHeader('Cache-Control', 'public, max-age=2592000, stale-while-revalidate=86400');
      } else if (/\.html$/i.test(fileName)) {
        res.setHeader('Cache-Control', 'no-cache');
      }
    },
  }));

  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.setHeader('Cache-Control', 'no-cache');
    return res.sendFile(storefrontIndex);
  });
}

app.use((req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

app.use(errorHandler);

const PORT = process.env.PORT || 5000;
const MONGO_RETRY_INTERVAL_MS = Number.parseInt(process.env.MONGO_RETRY_INTERVAL_MS || '30000', 10);
let server;
let isMongoConnectAttemptInFlight = false;
let lastMongoError = null;

const shutdown = async (signal) => {
  console.info(`${signal} received. Shutting down gracefully...`);

  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }

  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close(false);
  }

  process.exit(0);
};

const connectDatabase = async () => {
  if (mongoose.connection.readyState === 1 || mongoose.connection.readyState === 2 || isMongoConnectAttemptInFlight) {
    return;
  }

  isMongoConnectAttemptInFlight = true;

  try {
    await connectDB();
    lastMongoError = null;
  } catch (err) {
    lastMongoError = err;
    console.error('MongoDB is not connected yet:', err.message);
  } finally {
    isMongoConnectAttemptInFlight = false;
  }
};

const requireDatabase = (req, res, next) => {
  if (mongoose.connection.readyState === 1) {
    return next();
  }

  return res.status(503).json({
    message: 'Database is not connected. Please check MongoDB Atlas network access and credentials.',
    database: 'disconnected',
    details: isProduction ? undefined : lastMongoError?.message,
  });
};

const startServer = () => {
  server = app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`Port ${PORT} is already in use. Please close the other process or use a different port.`);
      process.exit(1);
    } else {
      throw err;
    }
  });

  connectDatabase();
  setInterval(connectDatabase, MONGO_RETRY_INTERVAL_MS).unref();
};

process.on('unhandledRejection', (err) => {
  console.error('Unhandled Rejection:', err);
  if (isProduction) {
    shutdown('unhandledRejection').catch((shutdownError) => {
      console.error('Graceful shutdown failed:', shutdownError);
      process.exit(1);
    });
  }
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception:', err);
  process.exit(1);
});

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

startServer();
