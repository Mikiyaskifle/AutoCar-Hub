import { Service } from '../models/Service.js';

// Pricing configuration with 20 car types
const PRICING = {
    parking: {
        'Hatchback - Small': 4,
        'Hatchback - Medium': 5,
        'Hatchback - Large': 6,
        'Sedan - Compact': 5,
        'Sedan - Mid-size': 6,
        'Sedan - Full-size': 7,
        'Sedan - Luxury': 10,
        'SUV - Compact': 6,
        'SUV - Mid-size': 8,
        'SUV - Full-size': 10,
        'SUV - Luxury': 15,
        'Coupe - Sports': 8,
        'Coupe - Luxury': 12,
        'Convertible - Compact': 7,
        'Convertible - Luxury': 14,
        'Minivan': 8,
        'Pickup Truck - Small': 7,
        'Pickup Truck - Large': 12,
        'Van - Passenger': 10,
        'Van - Commercial': 15
    },
    washing: {
        'Hatchback - Small': 12,
        'Hatchback - Medium': 15,
        'Hatchback - Large': 18,
        'Sedan - Compact': 15,
        'Sedan - Mid-size': 20,
        'Sedan - Full-size': 25,
        'Sedan - Luxury': 35,
        'SUV - Compact': 20,
        'SUV - Mid-size': 25,
        'SUV - Full-size': 30,
        'SUV - Luxury': 45,
        'Coupe - Sports': 25,
        'Coupe - Luxury': 40,
        'Convertible - Compact': 30,
        'Convertible - Luxury': 50,
        'Minivan': 25,
        'Pickup Truck - Small': 20,
        'Pickup Truck - Large': 35,
        'Van - Passenger': 30,
        'Van - Commercial': 40
    }
};

export const calculatePrice = (req, res) => {
    try {
        const { service_type, car_type, start_time, end_time } = req.body;
        
        if (!service_type || !car_type) {
            return res.status(400).json({ message: 'Service type and car type are required' });
        }

        let washing_price = 0;
        let parking_price = 0;
        let duration_hours = 0;

        // Calculate washing price
        if (service_type === 'washing' || service_type === 'both') {
            washing_price = PRICING.washing[car_type] || 0;
        }

        // Calculate parking price
        if ((service_type === 'parking' || service_type === 'both') && start_time && end_time) {
            const start = new Date(start_time);
            const end = new Date(end_time);
            
            if (isNaN(start.getTime()) || isNaN(end.getTime())) {
                return res.status(400).json({ message: 'Invalid start or end time' });
            }

            if (end <= start) {
                return res.status(400).json({ message: 'End time must be after start time' });
            }

            duration_hours = (end - start) / (1000 * 60 * 60);
            parking_price = (PRICING.parking[car_type] || 0) * duration_hours;
        }

        let total_price = washing_price + parking_price;
        
        // Apply 10% discount for combined services
        if (service_type === 'both') {
            total_price *= 0.9;
        }

        res.json({
            washing_price: parseFloat(washing_price.toFixed(2)),
            parking_price: parseFloat(parking_price.toFixed(2)),
            duration_hours: parseFloat(duration_hours.toFixed(2)),
            total_price: parseFloat(total_price.toFixed(2))
        });
    } catch (error) {
        console.error('Price calculation error:', error);
        res.status(500).json({ message: 'Error calculating price', error: error.message });
    }
};

export const bookService = async (req, res) => {
    try {
        const { service_type, car_type, start_time, end_time, special_instructions } = req.body;
        const user_id = req.userId;

        if (!service_type || !car_type) {
            return res.status(400).json({ message: 'Service type and car type are required' });
        }

        // Calculate price
        const priceResponse = await new Promise((resolve) => {
            calculatePrice({ body: { service_type, car_type, start_time, end_time } }, {
                json: (data) => resolve(data),
                status: (code) => ({ json: (data) => resolve({ error: data, code }) })
            });
        });

        if (priceResponse.error) {
            return res.status(priceResponse.code || 400).json(priceResponse.error);
        }

        const serviceId = await Service.create({
            user_id,
            service_type,
            car_type,
            start_time: service_type === 'parking' || service_type === 'both' ? start_time : null,
            end_time: service_type === 'parking' || service_type === 'both' ? end_time : null,
            duration_hours: priceResponse.duration_hours,
            washing_price: priceResponse.washing_price,
            parking_price: priceResponse.parking_price,
            total_price: priceResponse.total_price,
            special_instructions: special_instructions || ''
        });

        res.status(201).json({ 
            message: 'Service booked successfully', 
            serviceId, 
            price: priceResponse 
        });
    } catch (error) {
        console.error('Service booking error:', error);
        res.status(500).json({ message: 'Error booking service', error: error.message });
    }
};

export const getUserServices = async (req, res) => {
    try {
        const services = await Service.findByUserId(req.userId);
        res.json(services);
    } catch (error) {
        console.error('Get user services error:', error);
        res.status(500).json({ message: 'Error fetching services', error: error.message });
    }
};

export const getAllServices = async (req, res) => {
    try {
        const services = await Service.findAll();
        res.json(services);
    } catch (error) {
        console.error('Get all services error:', error);
        res.status(500).json({ message: 'Error fetching services', error: error.message });
    }
};

export const getServicesByType = async (req, res) => {
    try {
        const { type } = req.params;
        const validTypes = ['parking', 'washing', 'both'];
        
        if (!validTypes.includes(type)) {
            return res.status(400).json({ message: 'Invalid service type' });
        }

        const services = await Service.findByType(type);
        res.json(services);
    } catch (error) {
        console.error('Get services by type error:', error);
        res.status(500).json({ message: 'Error fetching services', error: error.message });
    }
};

export const updateServiceStatus = async (req, res) => {
    try {
        const { serviceId } = req.params;
        const { status } = req.body;

        const validStatuses = ['pending', 'active', 'completed', 'cancelled'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({ message: 'Invalid status' });
        }

        const affectedRows = await Service.updateStatus(serviceId, status);
        if (affectedRows === 0) {
            return res.status(404).json({ message: 'Service not found' });
        }

        res.json({ message: 'Service status updated successfully' });
    } catch (error) {
        console.error('Update service status error:', error);
        res.status(500).json({ message: 'Error updating service status', error: error.message });
    }
};