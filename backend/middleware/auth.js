import jwt from 'jsonwebtoken';

export const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ message: 'Access token required' });
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
        if (err) {
            return res.status(403).json({ message: 'Invalid or expired token' });
        }
        
        if (decoded.userId) {
            req.userId = decoded.userId;
            req.userRole = decoded.role;
        } else if (decoded.adminId) {
            req.adminId = decoded.adminId;
            req.userRole = 'admin';
        } else {
            return res.status(403).json({ message: 'Invalid token payload' });
        }
        
        next();
    });
};

export const authenticateAdmin = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ message: 'Access token required' });
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, admin) => {
        if (err || admin.role !== 'admin') {
            return res.status(403).json({ message: 'Admin access required' });
        }
        req.adminId = admin.adminId;
        req.userRole = 'admin';
        next();
    });
};

export const optionalAuth = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (token) {
        jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
            if (!err) {
                if (decoded.userId) {
                    req.userId = decoded.userId;
                    req.userRole = decoded.role;
                } else if (decoded.adminId) {
                    req.adminId = decoded.adminId;
                    req.userRole = 'admin';
                }
            }
            next();
        });
    } else {
        next();
    }
};