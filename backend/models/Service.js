import pool from '../config/database.js';

export const Service = {
    async create(serviceData) {
        const [result] = await pool.execute(
            `INSERT INTO services (user_id, service_type, car_type, start_time, end_time, duration_hours, washing_price, parking_price, total_price, special_instructions) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [serviceData.user_id, serviceData.service_type, serviceData.car_type, serviceData.start_time, 
             serviceData.end_time, serviceData.duration_hours, serviceData.washing_price, 
             serviceData.parking_price, serviceData.total_price, serviceData.special_instructions]
        );
        return result.insertId;
    },

    async findByUserId(userId) {
        const [rows] = await pool.execute(
            `SELECT s.*, u.first_name, u.last_name, u.username 
             FROM services s 
             JOIN users u ON s.user_id = u.id 
             WHERE s.user_id = ? 
             ORDER BY s.booking_date DESC`,
            [userId]
        );
        return rows;
    },

    async findAll() {
        const [rows] = await pool.execute(
            `SELECT s.*, u.first_name, u.last_name, u.username, u.car_id_number 
             FROM services s 
             JOIN users u ON s.user_id = u.id 
             ORDER BY s.booking_date DESC`
        );
        return rows;
    },

    async findByType(serviceType) {
        const [rows] = await pool.execute(
            `SELECT s.*, u.first_name, u.last_name, u.username, u.car_id_number 
             FROM services s 
             JOIN users u ON s.user_id = u.id 
             WHERE s.service_type = ? 
             ORDER BY s.booking_date DESC`,
            [serviceType]
        );
        return rows;
    },

    async updateStatus(serviceId, status) {
        const [result] = await pool.execute(
            'UPDATE services SET status = ? WHERE id = ?',
            [status, serviceId]
        );
        return result.affectedRows;
    }
};