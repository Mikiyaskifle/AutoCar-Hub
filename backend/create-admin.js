import bcrypt from 'bcryptjs';
import mysql from 'mysql2/promise';

async function createAdmin() {
    try {
        // Database connection
        const connection = await mysql.createConnection({
            host: 'localhost',
            user: 'root',
            password: '',
            database: 'autocare_hub'
        });

        // Generate hash for miki1234
        const password = 'miki1234';
        const hashedPassword = await bcrypt.hash(password, 12);
        
        console.log('🔑 Password:', password);
        console.log('🔐 Generated Hash:', hashedPassword);

        // Delete existing admins
        await connection.execute('DELETE FROM admins');

        // Insert new admin
        const [result] = await connection.execute(
            'INSERT INTO admins (username, password, email, is_verified) VALUES (?, ?, ?, ?)',
            ['mikiyas', hashedPassword, 'mikiyas@autocarehub.com', 1]
        );

        console.log('✅ Admin created successfully!');
        console.log('📋 Admin Details:');
        console.log('   Username: mikiyas');
        console.log('   Password: miki1234');
        console.log('   Email: mikiyas@autocarehub.com');
        console.log('   ID:', result.insertId);

        // Verify the admin was created
        const [admins] = await connection.execute('SELECT * FROM admins');
        console.log('📊 Current admins in database:', admins);

        await connection.end();
        
    } catch (error) {
        console.error('💥 Error creating admin:', error);
    }
}

createAdmin();