const express = require('express');
const database = require('./db');
const routes = require('./routes');
const escapeHtml = require('escape-html');

const app = express();
const PORT = 3001;

// Ограничение размера запроса (DoS защита)
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// CORS
app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') return res.status(200).end();
    next();
});

// Защита от XSS: экранирование всех строк в ответе
app.use((req, res, next) => {
    const originalJson = res.json;
    res.json = function(data) {
        const escapeData = (obj) => {
            if (typeof obj === 'string') return escapeHtml(obj);
            if (Array.isArray(obj)) return obj.map(escapeData);
            if (obj && typeof obj === 'object') {
                return Object.fromEntries(
                    Object.entries(obj).map(([k, v]) => [k, escapeData(v)])
                );
            }
            return obj;
        };
        return originalJson.call(this, escapeData(data));
    };
    next();
});

// Маршруты приложения
app.use('/', routes);

// 404
app.use((req, res) => {
    res.status(404).json({ error: 'Route not found' });
});

// Обработка ошибок
app.use((error, req, res, next) => {
    if (error.type === 'entity.too.large') {
        return res.status(413).json({ error: 'Request too large (max 1MB)' });
    }
    console.error('Server error:', error);
    res.status(500).json({ error: 'Internal server error' });
});

// Запуск сервера
app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
    console.log(`API available at http://localhost:${PORT}/tasks`);
});

// Закрытие БД при остановке
process.on('SIGINT', () => {
    database.close((err) => {
        if (err) console.error('Error closing DB:', err);
        else console.log('Database connection closed');
        process.exit(0);
    });
});