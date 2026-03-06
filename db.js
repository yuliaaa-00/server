const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'tasks.db');

// Создаем подключение к базе данных
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Ошибка подключения к БД:', err);
    } else {
        console.log('Подключено к SQLite базе данных');
        
        // Создаем таблицу, если её нет
        db.run(`
            CREATE TABLE IF NOT EXISTS tasks (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                text TEXT NOT NULL,
                completed INTEGER DEFAULT 0
            )
        `, (err) => {
            if (err) {
                console.error('Ошибка создания таблицы:', err);
            } else {
                console.log('Таблица tasks готова');
                
                // Добавляем начальные данные, если таблица пуста
                db.get('SELECT COUNT(*) as count FROM tasks', (err, row) => {
                    if (err) return;
                    if (row.count === 0) {
                        const initialTasks = [
                            ['Помыть посуду', 1],
                            ['Сделать уроки', 0],
                            ['Купить продукты', 0],
                            ['Позвонить маме', 1],
                            ['Почитать книгу', 0],
                            ['Сходить в спортзал', 0],
                            ['Подготовить отчет', 0],
                            ['<script>alert("XSS тест")</script>', 0],
                            ['Изучить JavaScript', 1],
                            ['Написать код', 0]
                        ];
                        
                        const stmt = db.prepare('INSERT INTO tasks (text, completed) VALUES (?, ?)');
                        initialTasks.forEach(task => stmt.run(task[0], task[1]));
                        stmt.finalize();
                        console.log('Добавлены начальные данные');
                    }
                });
            }
        });
    }
});

module.exports = db;