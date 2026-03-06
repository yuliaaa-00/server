const express = require('express');
const database = require('./db');
const router = express.Router();

// ===== ПОЛУЧИТЬ ВСЕ ЗАДАЧИ С ПАГИНАЦИЕЙ И ФИЛЬТРАЦИЕЙ =====
router.get('/tasks', (request, response) => {
    const filter = request.query.filter || 'all';
    const page = parseInt(request.query.page) || 1;
    const limit = parseInt(request.query.limit) || 5;
    const offset = (page - 1) * limit;
    
    let whereClause = '';
    let params = [];
    
    if (filter === 'active') {
        whereClause = 'WHERE completed = 0';
    } else if (filter === 'completed') {
        whereClause = 'WHERE completed = 1';
    }
    
    // Получаем общее количество для пагинации
    const countQuery = `SELECT COUNT(*) as total FROM tasks ${whereClause}`;
    
    database.get(countQuery, params, (err, countResult) => {
        if (err) {
            console.error("Ошибка подсчета:", err);
            return response.status(500).json({ error: 'Ошибка базы данных' });
        }
        
        const totalItems = countResult ? countResult.total : 0;
        const totalPages = Math.ceil(totalItems / limit);
        
        // Получаем задачи для текущей страницы
        const tasksQuery = `SELECT * FROM tasks ${whereClause} ORDER BY id LIMIT ? OFFSET ?`;
        
        database.all(tasksQuery, [...params, limit, offset], (err, tasks) => {
            if (err) {
                console.error("Ошибка получения задач:", err);
                return response.status(500).json({ error: 'Ошибка базы данных' });
            }
            
            response.json({
                tasks: tasks || [],
                pagination: {
                    currentPage: page,
                    totalPages: totalPages,
                    totalItems: totalItems,
                    itemsPerPage: limit
                }
            });
        });
    });
});

// ===== ПОЛУЧИТЬ ЗАДАЧУ ПО ID =====
router.get('/tasks/:id', (request, response) => {
    const id = request.params.id;
    
    database.get("SELECT * FROM tasks WHERE id = ?", [id], (err, task) => {
        if (err) {
            console.error("Ошибка получения задачи:", err);
            return response.status(500).json({ error: 'Ошибка базы данных' });
        }
        
        if (!task) {
            return response.status(404).json({ error: 'Задача не найдена' });
        }
        
        response.json(task);
    });
});

// ===== СОЗДАТЬ НОВУЮ ЗАДАЧУ =====
router.post('/tasks', (request, response) => {
    const { text, completed } = request.body;
    
    if (!text || typeof text !== 'string' || text.trim() === '') {
        return response.status(400).json({ error: 'Текст задачи не может быть пустым' });
    }
    
    const completedValue = completed ? 1 : 0;
    
    database.run(
        "INSERT INTO tasks (text, completed) VALUES (?, ?)", 
        [text, completedValue], 
        function(error) {
            if (error) {
                console.error("Ошибка создания:", error);
                return response.status(500).json({ error: 'Ошибка создания' });
            }
            
            response.status(201).json({ 
                id: this.lastID,
                text: text,
                completed: completedValue
            });
        }
    );
});

// ===== ОБНОВИТЬ ЗАДАЧУ =====
router.put('/tasks/:id', (request, response) => {
    const taskId = request.params.id;
    const { text, completed } = request.body;
    
    if (!text || typeof text !== 'string' || text.trim() === '') {
        return response.status(400).json({ error: 'Текст задачи не может быть пустым' });
    }
    
    const completedValue = completed ? 1 : 0;
    
    database.run(
        "UPDATE tasks SET text = ?, completed = ? WHERE id = ?",
        [text, completedValue, taskId], 
        function(error) {
            if (error) {
                console.error("Ошибка обновления:", error);
                return response.status(500).json({ error: 'Ошибка обновления' });
            }
            
            if (this.changes === 0) {
                return response.status(404).json({ error: 'Задача не найдена' });
            }
            
            response.json({ 
                id: Number(taskId),
                text: text,
                completed: completedValue
            });
        }
    );
});

// ===== УДАЛИТЬ ЗАДАЧУ =====
router.delete('/tasks/:id', (request, response) => {
    const taskId = request.params.id;
    
    database.run(
        "DELETE FROM tasks WHERE id = ?",
        [taskId], 
        function(error) {
            if (error) {
                console.error("Ошибка удаления:", error);
                return response.status(500).json({ error: 'Ошибка удаления' });
            }
            
            if (this.changes === 0) {
                return response.status(404).json({ error: 'Задача не найдена' });
            }
            
            response.json({ success: true });
        }
    );
});

// ===== УДАЛИТЬ ВСЕ ВЫПОЛНЕННЫЕ =====
router.delete('/tasks/completed', (request, response) => {
    database.run(
        "DELETE FROM tasks WHERE completed = 1",
        [],
        function(error) {
            if (error) {
                console.error("Ошибка удаления выполненных:", error);
                return response.status(500).json({ error: 'Ошибка удаления' });
            }
            
            response.json({ 
                success: true,
                deleted: this.changes 
            });
        }
    );
});

module.exports = router;