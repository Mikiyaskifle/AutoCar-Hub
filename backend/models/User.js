import pool from '../config/database.js';

export const User = {
    async create(userData) {
        const [result] = await pool.execute(
            `INSERT INTO users (first_name, last_name, username, password, car_id_number, car_type, phone, email) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [userData.first_name, userData.last_name, userData.username, userData.password, 
             userData.car_id_number, userData.car_type, userData.phone, userData.email]
        );
        return result.insertId;
    },

    async findByUsername(username) {
        const [rows] = await pool.execute(
            'SELECT * FROM users WHERE username = ?',
            [username]
        );
        return rows[0];
    },

    async findById(id) {
        const [rows] = await pool.execute(
            'SELECT id, first_name, last_name, username, car_id_number, car_type, phone, email, role, created_at FROM users WHERE id = ?',
            [id]
        );
        return rows[0];
    },

    async findAll() {
        const [rows] = await pool.execute(
            'SELECT id, first_name, last_name, username, car_id_number, car_type, phone, email, role, created_at FROM users ORDER BY created_at DESC'
        );
        return rows;
    }
};