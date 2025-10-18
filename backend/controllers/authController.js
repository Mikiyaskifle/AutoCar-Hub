import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { Admin } from '../models/Admin.js';
import pool from '../config/database.js';

export const registerUser = async (req, res) => {
    try {
        const { first_name, last_name, username, password, car_id_number, car_type, phone, email } = req.body;

        console.log('👤 Registration attempt:', { username, car_id_number });

        // Validation
        if (!first_name || !last_name || !username || !password || !car_id_number || !car_type) {
            return res.status(400).json({ message: 'All required fields must be provided' });
        }

        // Check if user exists
        const existingUser = await User.findByUsername(username);
        if (existingUser) {
            return res.status(400).json({ message: 'Username already exists' });
        }

        // Check if car ID exists
        try {
            const [existingCar] = await pool.execute(
                'SELECT id FROM users WHERE car_id_number = ?',
                [car_id_number]
            );
            if (existingCar.length > 0) {
                return res.status(400).json({ message: 'Car ID number already registered' });
            }
        } catch (error) {
            console.error('Error checking car ID:', error);
            return res.status(500).json({ message: 'Error checking car ID availability' });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 12);

        // Create user
        const userId = await User.create({
            first_name,
            last_name,
            username,
            password: hashedPassword,
            car_id_number,
            car_type,
            phone,
            email
        });

        console.log('✅ User registered successfully:', userId);

        res.status(201).json({ 
            message: 'User registered successfully', 
            userId,
            user: {
                id: userId,
                first_name,
                last_name,
                username,
                car_type
            }
        });
    } catch (error) {
        console.error('💥 Registration error:', error);
        res.status(500).json({ message: 'Server error during registration', error: error.message });
    }
};

export const loginUser = async (req, res) => {
    try {
        const { username, password } = req.body;

        console.log('👤 User login attempt:', username);

        if (!username || !password) {
            return res.status(400).json({ message: 'Username and password are required' });
        }

        // Check user
        const user = await User.findByUsername(username);
        if (!user) {
            console.log('❌ User not found:', username);
            return res.status(400).json({ message: 'Invalid credentials' });
        }

        // Check password
        console.log('🔑 User password check for:', username);
        const isMatch = await bcrypt.compare(password, user.password);
        console.log('✅ User password match:', isMatch);

        if (!isMatch) {
            console.log('❌ User password mismatch for:', username);
            return res.status(400).json({ message: 'Invalid credentials' });
        }

        // Create token
        const token = jwt.sign(
            { 
                userId: user.id, 
                username: user.username, 
                role: user.role 
            },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );

        console.log('✅ User login successful:', user.username);

        res.json({
            message: 'Login successful',
            token,
            user: {
                id: user.id,
                username: user.username,
                first_name: user.first_name,
                last_name: user.last_name,
                role: user.role,
                car_type: user.car_type
            }
        });
    } catch (error) {
        console.error('💥 User login error:', error);
        res.status(500).json({ message: 'Server error during login', error: error.message });
    }
};

export const loginAdmin = async (req, res) => {
    try {
        const { username, password } = req.body;

        console.log('🔐 ADMIN LOGIN DEBUG START ======================');
        console.log('📧 Username received:', username);
        console.log('🔑 Password received:', password);
        console.log('📏 Password length:', password.length);

        if (!username || !password) {
            console.log('❌ Missing username or password');
            return res.status(400).json({ message: 'Username and password are required' });
        }

        // Check admin
        const admin = await Admin.findByUsername(username);
        console.log('📋 Database admin record:', admin);

        if (!admin) {
            console.log('❌ No admin found with username:', username);
            
            // Check what admins exist in database
            const [allAdmins] = await pool.execute('SELECT username FROM admins');
            console.log('📊 All admins in database:', allAdmins);
            
            return res.status(400).json({ message: 'Invalid credentials' });
        }

        console.log('🔍 Admin found details:', {
            id: admin.id,
            username: admin.username,
            is_verified: admin.is_verified,
            password_hash: admin.password,
            hash_length: admin.password.length
        });

        // Test the password with bcrypt
        console.log('🧪 Testing password with bcrypt...');
        const isMatch = await bcrypt.compare(password, admin.password);
        console.log('✅ Bcrypt compare result:', isMatch);

        if (!isMatch) {
            console.log('❌ PASSWORD MISMATCH DETAILS:');
            console.log('   Input password:', `"${password}"`);
            console.log('   Input length:', password.length);
            console.log('   Stored hash:', admin.password);
            console.log('   Hash length:', admin.password.length);
            
            // Test common passwords to see what works
            console.log('🔍 Testing common passwords:');
            const testPasswords = [
                'miki1234', 'admin123', 'password', 'admin', 
                '123456', 'miki', 'mikiyas', 'Miki1234'
            ];
            
            for (const testPwd of testPasswords) {
                const testResult = await bcrypt.compare(testPwd, admin.password);
                console.log(`   Testing "${testPwd}": ${testResult}`);
                if (testResult) {
                    console.log(`🎯 FOUND WORKING PASSWORD: "${testPwd}"`);
                    break;
                }
            }
            
            return res.status(400).json({ message: 'Invalid credentials' });
        }

        // Check verification status
        console.log('✅ Password matched!');
        console.log('🔒 Verification status:', admin.is_verified);

        if (!admin.is_verified) {
            console.log('❌ Admin account not verified');
            return res.status(400).json({ message: 'Admin account not verified' });
        }

        // Create token
        const token = jwt.sign(
            { 
                adminId: admin.id, 
                username: admin.username, 
                role: 'admin' 
            },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );

        console.log('🎫 JWT Token generated successfully');
        console.log('✅ ADMIN LOGIN SUCCESSFUL for:', username);
        console.log('🔐 ADMIN LOGIN DEBUG END ========================');

        res.json({
            message: 'Admin login successful',
            token,
            admin: {
                id: admin.id,
                username: admin.username,
                email: admin.email
            }
        });
    } catch (error) {
        console.error('💥 CRITICAL ADMIN LOGIN ERROR:', error);
        console.error('💥 Error stack:', error.stack);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

export const getProfile = async (req, res) => {
    try {
        const user = await User.findById(req.userId);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        res.json({ user });
    } catch (error) {
        console.error('💥 Get profile error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

// Helper function to create admin (for development)
export const createAdmin = async (req, res) => {
    try {
        const { username, password, email } = req.body;
        
        console.log('🛠️ Creating admin account...');
        console.log('📧 Username:', username);
        console.log('🔑 Password:', password);
        
        if (!username || !password) {
            return res.status(400).json({ message: 'Username and password are required' });
        }

        // Check if admin already exists
        const existingAdmin = await Admin.findByUsername(username);
        if (existingAdmin) {
            console.log('⚠️ Admin already exists, deleting old one...');
            await pool.execute('DELETE FROM admins WHERE username = ?', [username]);
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 12);
        console.log('🔐 Generated hash:', hashedPassword);
        
        // Insert into database
        const [result] = await pool.execute(
            'INSERT INTO admins (username, password, email, is_verified) VALUES (?, ?, ?, ?)',
            [username, hashedPassword, email || `${username}@autocarehub.com`, true]
        );

        console.log('✅ Admin created successfully:', {
            id: result.insertId,
            username,
            password: password,
            hash: hashedPassword
        });

        // Verify the admin was created
        const [newAdmin] = await pool.execute('SELECT * FROM admins WHERE username = ?', [username]);
        console.log('📋 Verified admin in database:', newAdmin[0]);

        res.status(201).json({
            message: 'Admin created successfully',
            admin: {
                id: result.insertId,
                username,
                email: email || `${username}@autocarehub.com`,
                password_hash: hashedPassword
            }
        });
    } catch (error) {
        console.error('💥 Create admin error:', error);
        res.status(500).json({ message: 'Error creating admin', error: error.message });
    }
};

// Function to reset and create default admin
export const resetAdmin = async (req, res) => {
    try {
        console.log('🔄 Resetting admin account...');
        
        // Delete all existing admins
        await pool.execute('DELETE FROM admins');
        console.log('🗑️ Deleted all existing admins');
        
        // Create new admin with username: mikiyas, password: miki1234
        const username = 'mikiyas';
        const password = 'miki1234';
        const email = 'mikiyas@autocarehub.com';
        
        const hashedPassword = await bcrypt.hash(password, 12);
        console.log('🔐 Generated hash for miki1234:', hashedPassword);
        
        const [result] = await pool.execute(
            'INSERT INTO admins (username, password, email, is_verified) VALUES (?, ?, ?, ?)',
            [username, hashedPassword, email, true]
        );

        console.log('✅ Default admin created successfully');
        
        // Verify
        const [admins] = await pool.execute('SELECT * FROM admins');
        console.log('📊 Current admins in database:', admins);

        res.json({
            message: 'Admin reset successfully',
            admin: {
                id: result.insertId,
                username,
                password: 'miki1234',
                email,
                hash: hashedPassword
            },
            all_admins: admins
        });
    } catch (error) {
        console.error('💥 Reset admin error:', error);
        res.status(500).json({ message: 'Error resetting admin', error: error.message });
    }
};