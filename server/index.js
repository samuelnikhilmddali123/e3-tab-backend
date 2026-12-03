const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const swaggerUi = require('swagger-ui-express');
const swaggerJsdoc = require('swagger-jsdoc');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();
const PORT = process.env.PORT || 5001;

// Production & Local CORS Configuration
const extraAllowedOrigins = (process.env.CORS_ORIGINS || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);

const corsOptions = {
    origin: (origin, callback) => {
        // Allow requests with no origin (React Native mobile app, curl, Easebuzz webhooks)
        if (!origin) return callback(null, true);

        const isAllowed =
            origin === 'https://e3-tab-backend.vercel.app' ||
            /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin) ||
            /^https:\/\/([a-z0-9-]+\.)?ethree\.in$/i.test(origin) ||
            /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin) ||
            extraAllowedOrigins.includes(origin);

        if (isAllowed) {
            return callback(null, true);
        }
        return callback(null, true); // Permit mobile/POS webviews while explicitly echoing allowed headers/methods
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-auth-token', 'ngrok-skip-browser-warning'],
    credentials: true
};

// Middleware
app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Swagger Documentation Setup (Ethree POS API)
const swaggerOptions = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'ETHREE POS API',
            version: '1.0.0',
            description: 'API documentation for ETHREE POS System',
        },
        servers: [
            {
                url: 'https://e3-tab-backend.vercel.app',
                description: 'Production Server (Vercel)'
            },
            {
                url: `http://localhost:${PORT}`,
                description: 'Local Server'
            }
        ],
    },
    apis: [path.join(__dirname, 'routes/*.js')],
};

try {
    const swaggerDocs = swaggerJsdoc(swaggerOptions);
    app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocs));
} catch (swaggerErr) {
    console.warn('Swagger initialization skipped:', swaggerErr.message);
}

// Database Connection (Cached for Serverless)
const mongoose = require('mongoose');
let cached = global.mongoose;

if (!cached) {
    cached = global.mongoose = { conn: null, promise: null };
}

const connectDB = async () => {
    if (cached.conn) {
        return cached.conn;
    }

    if (!cached.promise) {
        const opts = {
            bufferCommands: false,
            serverSelectionTimeoutMS: 5000,
            socketTimeoutMS: 45000,
        };

        const MONGO_FALLBACK = "mongodb://localhost:27017/ethree_pos";
        cached.promise = mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI || MONGO_FALLBACK, opts).then((mongoose) => {
            console.log(' New MongoDB Connection Established');
            return mongoose;
        });
    }

    try {
        cached.conn = await cached.promise;
    } catch (e) {
        cached.promise = null;
        throw e;
    }

    return cached.conn;
};

// Ensure DB is connected for every request in serverless environment
app.use(async (req, res, next) => {
    try {
        await connectDB();
        console.log('[API] DB Connected. State:', mongoose.connection.readyState);
        next();
    } catch (error) {
        console.error('Database Connection Failed:', error);
        res.status(500).json({
            error: 'Database Connection Failed',
            message: error.message,
            readyState: mongoose.connection.readyState,
            hint: 'Check MONGODB_URI in Vercel and Atlas IP whitelisting (0.0.0.0/0).'
        });
    }
});

// Debugging middleware for Vercel
app.use((req, res, next) => {
    console.log(`[API] ${req.method} ${req.url}`);
    next();
});

// Import Routes
const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const orderRoutes = require('./routes/orders');
const bookingRoutes = require('./routes/bookings');
const loyaltyRoutes = require('./routes/loyalty');
const ticketRoutes = require('./routes/tickets');
const paymentRoutes = require('./routes/payments');

// Flexible routing: Handle both /api/* and /*
app.use('/api/auth', authRoutes);
app.use('/auth', authRoutes);

app.use('/api/products', productRoutes);
app.use('/products', productRoutes);

app.use('/api/orders', orderRoutes);
app.use('/orders', orderRoutes);

app.use('/api/payments', paymentRoutes);
app.use('/payments', paymentRoutes);

app.use('/api/bookings', bookingRoutes);
app.use('/bookings', bookingRoutes);

app.use('/api/loyalty', loyaltyRoutes);
app.use('/loyalty', loyaltyRoutes);

app.use('/api/tickets', ticketRoutes);
app.use('/tickets', ticketRoutes);

// Root Route
app.get('/api', (req, res) => {
    res.json({
        status: 'online',
        message: 'Ethree Express API is running on Vercel.',
        database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
        dbState: mongoose.connection.readyState
    });
});

app.get('/', (req, res) => {
    res.send('Ethree Express API is running on Vercel (Root).');
});

if (process.env.NODE_ENV !== 'production') {
    app.listen(PORT, '0.0.0.0', () => {
        console.log(`Server running on 0.0.0.0:${PORT}`);
    });
}

// Export the app for Vercel
module.exports = app;
