import pool from '../config/database.js';

export const Message = {
    async create(messageData) {
        const [result] = await pool.execute(
            `INSERT INTO messages (user_id, subject, message, priority) 
             VALUES (?, ?, ?, ?)`,
            [messageData.user_id, messageData.subject, messageData.message, messageData.priority]
        );
        return result.insertId;
    },

    async findAll() {
        const [rows] = await pool.execute(
            `SELECT m.*, u.first_name, u.last_name, u.username, u.email 
             FROM messages m 
             JOIN users u ON m.user_id = u.id 
             ORDER BY 
                 CASE m.priority 
                     WHEN 'high' THEN 1 
                     WHEN 'medium' THEN 2 
                     WHEN 'low' THEN 3 
                 END, 
                 m.created_at DESC`
        );
        return rows;
    },

    async updateStatus(messageId, status) {
        const [result] = await pool.execute(
            'UPDATE messages SET status = ? WHERE id = ?',
            [status, messageId]
        );
        return result.affectedRows;
    },

    async findByUserId(userId) {
        const [rows] = await pool.execute(
            'SELECT * FROM messages WHERE user_id = ? ORDER BY created_at DESC',
            [userId]
        );
        return rows;
    }
};