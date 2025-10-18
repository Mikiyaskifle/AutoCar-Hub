import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.js';
import serviceRoutes from './routes/services.js';
import messageRoutes from './routes/messages.js';
import userRoutes from './routes/users.js';
import pool from './config/database.js';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
    origin: ['http://localhost:3000', 'http://127.0.0.1:3000'],
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging middleware
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
    if (req.body && Object.keys(req.body).length > 0) {
        console.log('📦 Request body:', req.body);
    }
    next();
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/users', userRoutes);

// Health check route
app.get('/api/health', (req, res) => {
    res.json({ 
        message: 'AutoCare Hub API is running!',
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV,
        version: '1.0.0',
        database: 'MySQL'
    });
});

// Debug routes for admin management
app.get('/api/debug/admins', async (req, res) => {
    try {
        const [admins] = await pool.execute('SELECT id, username, email, is_verified, LENGTH(password) as hash_length FROM admins');
        console.log('🔍 Debug - All admins:', admins);
        res.json({ 
            success: true, 
            admins,
            count: admins.length
        });
    } catch (error) {
        console.error('Debug admins error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

app.post('/api/debug/test-admin-login', async (req, res) => {
    try {
        const { username, password } = req.body;
        console.log('🧪 Test admin login request:', { username, password });
        
        const [admins] = await pool.execute('SELECT * FROM admins WHERE username = ?', [username]);
        console.log('🧪 Found admins:', admins);
        
        if (admins.length === 0) {
            return res.json({ 
                success: false, 
                error: 'Admin not found',
                availableAdmins: await getAvailableAdmins()
            });
        }
        
        const admin = admins[0];
        const bcrypt = await import('bcryptjs');
        const isMatch = await bcrypt.default.compare(password, admin.password);
        
        const result = {
            success: isMatch,
            username,
            passwordProvided: password,
            adminExists: true,
            passwordMatch: isMatch,
            adminDetails: {
                id: admin.id,
                username: admin.username,
                is_verified: admin.is_verified,
                email: admin.email
            }
        };
        
        console.log('🧪 Test login result:', result);
        res.json(result);
        
    } catch (error) {
        console.error('Test login error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Admin reset route (for development)
app.post('/api/debug/reset-admin', async (req, res) => {
    try {
        console.log('🔄 Manual admin reset requested...');
        
        // Delete all existing admins
        await pool.execute('DELETE FROM admins');
        console.log('🗑️ Deleted all existing admins');
        
        // Create default admin
        const username = 'mikiyas';
        const password = 'miki1234';
        const email = 'mikiyas@autocarehub.com';
        
        const bcrypt = await import('bcryptjs');
        const hashedPassword = await bcrypt.default.hash(password, 12);
        
        const [result] = await pool.execute(
            'INSERT INTO admins (username, password, email, is_verified) VALUES (?, ?, ?, ?)',
            [username, hashedPassword, email, true]
        );

        console.log('✅ Default admin created successfully');
        
        // Verify
        const [admins] = await pool.execute('SELECT * FROM admins');
        
        res.json({
            success: true,
            message: 'Admin reset successfully',
            admin: {
                id: result.insertId,
                username,
                password: 'miki1234',
                email
            },
            all_admins: admins
        });
        
    } catch (error) {
        console.error('Manual reset error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Database connection test
app.get('/api/debug/database', async (req, res) => {
    try {
        const [users] = await pool.execute('SELECT COUNT(*) as user_count FROM users');
        const [admins] = await pool.execute('SELECT COUNT(*) as admin_count FROM admins');
        const [services] = await pool.execute('SELECT COUNT(*) as service_count FROM services');
        const [messages] = await pool.execute('SELECT COUNT(*) as message_count FROM messages');
        
        res.json({
            success: true,
            database: 'connected',
            counts: {
                users: users[0].user_count,
                admins: admins[0].admin_count,
                services: services[0].service_count,
                messages: messages[0].message_count
            }
        });
    } catch (error) {
        console.error('Database debug error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Helper function to get available admins
async function getAvailableAdmins() {
    try {
        const [admins] = await pool.execute('SELECT username FROM admins');
        return admins.map(admin => admin.username);
    } catch (error) {
        console.error('Error getting admins:', error);
        return [];
    }
}

// 404 handler
app.use('*', (req, res) => {
    console.log('❌ 404 - Route not found:', req.originalUrl);
    res.status(404).json({ 
        success: false,
        message: 'API route not found',
        path: req.originalUrl
    });
});

// Global error handler
app.use((err, req, res, next) => {
    console.error('💥 Global error handler:', err);
    res.status(500).json({ 
        success: false,
        message: 'Internal server error',
        ...(process.env.NODE_ENV === 'development' && { error: err.message, stack: err.stack })
    });
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
    console.log('💥 UNHANDLED REJECTION! Shutting down...');
    console.log(err.name, err.message);
    process.exit(1);
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
    console.log('💥 UNCAUGHT EXCEPTION! Shutting down...');
    console.log(err.name, err.message);
    process.exit(1);
});

// Start server
const server = app.listen(PORT, () => {
    console.log('='.repeat(50));
    console.log('🚗 AutoCare Hub Server Started Successfully!');
    console.log('='.repeat(50));
    console.log(`📍 Server running on port: ${PORT}`);
    console.log(`🌐 Environment: ${process.env.NODE_ENV}`);
    console.log(`🔗 Frontend URL: http://localhost:3000`);
    console.log(`🔧 Backend API: http://localhost:${PORT}/api`);
    console.log(`❤️ Health check: http://localhost:${PORT}/api/health`);
    console.log(`🐛 Debug admins: http://localhost:${PORT}/api/debug/admins`);
    console.log('='.repeat(50));
});

export default app;