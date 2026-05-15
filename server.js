const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Data Paths
const DATA_PATH = path.join(__dirname, 'data', 'tourism_data.json');
const REVIEWS_PATH = path.join(__dirname, 'data', 'reviews.json');

// Helper to read data
const readData = (filePath) => {
    try {
        const data = fs.readFileSync(filePath, 'utf8');
        return JSON.parse(data);
    } catch (err) {
        console.error(`Error reading ${filePath}:`, err);
        return [];
    }
};

// Helper to write data
const writeData = (filePath, data) => {
    try {
        fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
        return true;
    } catch (err) {
        console.error(`Error writing ${filePath}:`, err);
        return false;
    }
};

// API Endpoints

app.get('/api/stats', (req, res) => {
    const data = readData(DATA_PATH);
    const reviews = readData(REVIEWS_PATH);
    res.json({
        places: data.places ? data.places.length : 0,
        reviews: reviews.length,
        foods: data.foods ? data.foods.length : 0,
        hotels: data.hotels ? data.hotels.length : 0,
        events: data.events ? data.events.length : 0,
    });
});

app.get('/api/places', (req, res) => {
    const data = readData(DATA_PATH);
    const allReviews = readData(REVIEWS_PATH);
    const { category, search, sort } = req.query;

    let filtered = data.places || [];

    if (category && category !== 'all') {
        filtered = filtered.filter(p => p.category.toLowerCase() === category.toLowerCase());
    }

    if (search) {
        const query = search.toLowerCase();
        filtered = filtered.filter(p => 
            p.name.toLowerCase().includes(query) || 
            p.description.toLowerCase().includes(query) ||
            p.category.toLowerCase().includes(query)
        );
    }

    // Inject review counts
    filtered = filtered.map(p => {
        const pReviews = allReviews.filter(r => r.place_id === p.id);
        return { ...p, review_count: pReviews.length };
    });

    if (sort === 'rating') filtered.sort((a, b) => b.rating - a.rating);
    else if (sort === 'name') filtered.sort((a, b) => a.name.localeCompare(b.name));
    else filtered.sort((a, b) => a.id - b.id);

    res.json(filtered);
});

app.get('/api/places/:id', (req, res) => {
    const data = readData(DATA_PATH);
    const allReviews = readData(REVIEWS_PATH);
    const id = parseInt(req.params.id);
    const place = data.places.find(p => p.id === id);

    if (!place) return res.status(404).json({ error: 'Place not found' });

    const pReviews = allReviews
        .filter(r => r.place_id === id)
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    res.json({
        ...place,
        reviews: pReviews,
        review_count: pReviews.length
    });
});

app.get('/api/foods', (req, res) => {
    const data = readData(DATA_PATH);
    res.json(data.foods || []);
});

app.get('/api/hotels', (req, res) => {
    const data = readData(DATA_PATH);
    const { category } = req.query;
    let hotels = data.hotels || [];
    if (category && category !== 'all') {
        hotels = hotels.filter(h => h.category === category);
    }
    res.json(hotels);
});

app.get('/api/contacts', (req, res) => {
    const data = readData(DATA_PATH);
    res.json(data.contacts || []);
});

app.get('/api/events', (req, res) => {
    const data = readData(DATA_PATH);
    res.json(data.events || []);
});

app.get('/api/itineraries', (req, res) => {
    const data = readData(DATA_PATH);
    res.json(data.itineraries || []);
});

// Simple Auth Middleware
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
const auth = (req, res, next) => {
    const password = req.headers['x-admin-password'];
    if (password === ADMIN_PASSWORD) {
        next();
    } else {
        res.status(401).json({ error: 'Unauthorized' });
    }
};

app.post('/api/login', (req, res) => {
    const { password } = req.body;
    if (password === ADMIN_PASSWORD) {
        res.json({ success: true });
    } else {
        res.status(401).json({ error: 'Invalid password' });
    }
});

// Admin CRUD Endpoints

// Places CRUD
app.post('/api/places', auth, (req, res) => {
    const data = readData(DATA_PATH);
    const newPlace = { ...req.body, id: Date.now() };
    data.places.push(newPlace);
    if (writeData(DATA_PATH, data)) res.json(newPlace);
    else res.status(500).json({ error: 'Failed to save' });
});

app.put('/api/places/:id', auth, (req, res) => {
    const data = readData(DATA_PATH);
    const id = parseInt(req.params.id);
    const index = data.places.findIndex(p => p.id === id);
    if (index === -1) return res.status(404).json({ error: 'Not found' });
    data.places[index] = { ...data.places[index], ...req.body, id }; // Keep original ID
    if (writeData(DATA_PATH, data)) res.json(data.places[index]);
    else res.status(500).json({ error: 'Failed to save' });
});

app.delete('/api/places/:id', auth, (req, res) => {
    const data = readData(DATA_PATH);
    const id = parseInt(req.params.id);
    data.places = data.places.filter(p => p.id !== id);
    if (writeData(DATA_PATH, data)) res.json({ success: true });
    else res.status(500).json({ error: 'Failed to save' });
});

// Foods CRUD
app.post('/api/foods', auth, (req, res) => {
    const data = readData(DATA_PATH);
    const newItem = { ...req.body, id: Date.now() };
    data.foods.push(newItem);
    if (writeData(DATA_PATH, data)) res.json(newItem);
    else res.status(500).json({ error: 'Failed to save' });
});

app.put('/api/foods/:id', auth, (req, res) => {
    const data = readData(DATA_PATH);
    const id = parseInt(req.params.id);
    const index = data.foods.findIndex(i => i.id === id);
    if (index === -1) return res.status(404).json({ error: 'Not found' });
    data.foods[index] = { ...data.foods[index], ...req.body, id };
    if (writeData(DATA_PATH, data)) res.json(data.foods[index]);
    else res.status(500).json({ error: 'Failed to save' });
});

app.delete('/api/foods/:id', auth, (req, res) => {
    const data = readData(DATA_PATH);
    const id = parseInt(req.params.id);
    data.foods = data.foods.filter(i => i.id !== id);
    if (writeData(DATA_PATH, data)) res.json({ success: true });
    else res.status(500).json({ error: 'Failed to save' });
});

// Hotels CRUD
app.post('/api/hotels', auth, (req, res) => {
    const data = readData(DATA_PATH);
    const newItem = { ...req.body, id: Date.now() };
    data.hotels.push(newItem);
    if (writeData(DATA_PATH, data)) res.json(newItem);
    else res.status(500).json({ error: 'Failed to save' });
});

app.put('/api/hotels/:id', auth, (req, res) => {
    const data = readData(DATA_PATH);
    const id = parseInt(req.params.id);
    const index = data.hotels.findIndex(i => i.id === id);
    if (index === -1) return res.status(404).json({ error: 'Not found' });
    data.hotels[index] = { ...data.hotels[index], ...req.body, id };
    if (writeData(DATA_PATH, data)) res.json(data.hotels[index]);
    else res.status(500).json({ error: 'Failed to save' });
});

app.delete('/api/hotels/:id', auth, (req, res) => {
    const data = readData(DATA_PATH);
    const id = parseInt(req.params.id);
    data.hotels = data.hotels.filter(i => i.id !== id);
    if (writeData(DATA_PATH, data)) res.json({ success: true });
    else res.status(500).json({ error: 'Failed to save' });
});

// Reviews Moderation
app.get('/api/admin/reviews', auth, (req, res) => {
    res.json(readData(REVIEWS_PATH));
});

app.delete('/api/reviews/:id', auth, (req, res) => {
    let reviews = readData(REVIEWS_PATH);
    const id = parseInt(req.params.id);
    reviews = reviews.filter(r => r.id !== id);
    if (writeData(REVIEWS_PATH, reviews)) res.json({ success: true });
    else res.status(500).json({ error: 'Failed to save' });
});

app.post('/api/subscribe', (req, res) => {
    const { email } = req.body;
    console.log(`Newsletter subscription: ${email}`);
    // In a real app, you'd save this to a DB or send to a service
    res.json({ success: true, message: `Subscribed ${email} successfully!` });
});

// Fallback to index.html for SPA-like behavior
app.use((req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const server = app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});

server.on('error', (err) => {
    console.error('Server error:', err);
});

process.on('uncaughtException', (err) => {
    console.error('Uncaught Exception:', err);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});
