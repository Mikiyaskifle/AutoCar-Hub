import { Message } from '../models/Message.js';

export const createMessage = async (req, res) => {
    try {
        const { subject, message, priority } = req.body;
        const user_id = req.userId;

        if (!subject || !message) {
            return res.status(400).json({ message: 'Subject and message are required' });
        }

        const messageId = await Message.create({
            user_id,
            subject,
            message,
            priority: priority || 'medium'
        });

        res.status(201).json({ 
            message: 'Message sent successfully', 
            messageId 
        });
    } catch (error) {
        console.error('Create message error:', error);
        res.status(500).json({ message: 'Error sending message', error: error.message });
    }
};

export const getAllMessages = async (req, res) => {
    try {
        const messages = await Message.findAll();
        res.json(messages);
    } catch (error) {
        console.error('Get all messages error:', error);
        res.status(500).json({ message: 'Error fetching messages', error: error.message });
    }
};

export const getUserMessages = async (req, res) => {
    try {
        const messages = await Message.findByUserId(req.userId);
        res.json(messages);
    } catch (error) {
        console.error('Get user messages error:', error);
        res.status(500).json({ message: 'Error fetching messages', error: error.message });
    }
};

export const updateMessageStatus = async (req, res) => {
    try {
        const { messageId } = req.params;
        const { status } = req.body;

        const validStatuses = ['unread', 'read', 'resolved'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({ message: 'Invalid status' });
        }

        const affectedRows = await Message.updateStatus(messageId, status);
        if (affectedRows === 0) {
            return res.status(404).json({ message: 'Message not found' });
        }

        res.json({ message: 'Message status updated successfully' });
    } catch (error) {
        console.error('Update message status error:', error);
        res.status(500).json({ message: 'Error updating message status', error: error.message });
    }
};