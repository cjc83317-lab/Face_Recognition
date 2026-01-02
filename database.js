// Simulated SQL Database using JavaScript Objects
// This mimics SQL database structure and operations

class Database {
    constructor() {
        // Initialize database tables
        this.tables = {
            students: [],
            attendance: [],
            security_alerts: []
        };
        
        // Auto-increment IDs
        this.nextId = {
            students: 1,
            attendance: 1,
            security_alerts: 1
        };
    }

    // SQL-like INSERT operation
    insert(table, data) {
        if (!this.tables[table]) {
            console.error(`Table ${table} does not exist`);
            return null;
        }

        const record = {
            id: this.nextId[table]++,
            ...data,
            created_at: new Date().toISOString()
        };

        this.tables[table].push(record);
        return record;
    }

    // SQL-like SELECT operation
    select(table, conditions = {}) {
        if (!this.tables[table]) {
            console.error(`Table ${table} does not exist`);
            return [];
        }

        let results = [...this.tables[table]];

        // Apply WHERE conditions
        Object.keys(conditions).forEach(key => {
            results = results.filter(record => record[key] === conditions[key]);
        });

        return results;
    }

    // SQL-like SELECT with JOIN
    selectWithJoin(mainTable, joinTable, joinKey) {
        const mainRecords = this.tables[mainTable];
        const joinRecords = this.tables[joinTable];

        return mainRecords.map(record => {
            const joined = joinRecords.find(j => j.id === record[joinKey]);
            return {
                ...record,
                joined: joined || null
            };
        });
    }

    // SQL-like UPDATE operation
    update(table, id, updates) {
        if (!this.tables[table]) {
            console.error(`Table ${table} does not exist`);
            return false;
        }

        const index = this.tables[table].findIndex(record => record.id === id);
        if (index === -1) {
            console.error(`Record with id ${id} not found`);
            return false;
        }

        this.tables[table][index] = {
            ...this.tables[table][index],
            ...updates,
            updated_at: new Date().toISOString()
        };

        return true;
    }

    // SQL-like DELETE operation
    delete(table, id) {
        if (!this.tables[table]) {
            console.error(`Table ${table} does not exist`);
            return false;
        }

        const index = this.tables[table].findIndex(record => record.id === id);
        if (index === -1) {
            console.error(`Record with id ${id} not found`);
            return false;
        }

        this.tables[table].splice(index, 1);
        return true;
    }

    // SQL-like COUNT operation
    count(table, conditions = {}) {
        return this.select(table, conditions).length;
    }

    // SQL-like ORDER BY operation
    orderBy(table, field, order = 'ASC') {
        const results = [...this.tables[table]];
        return results.sort((a, b) => {
            if (order === 'ASC') {
                return a[field] > b[field] ? 1 : -1;
            } else {
                return a[field] < b[field] ? 1 : -1;
            }
        });
    }

    // SQL-like LIMIT operation
    limit(table, num) {
        return this.tables[table].slice(0, num);
    }

    // Get all records from a table
    getAll(table) {
        return this.tables[table] || [];
    }

    // Clear all data (like TRUNCATE)
    clearTable(table) {
        if (this.tables[table]) {
            this.tables[table] = [];
            this.nextId[table] = 1;
        }
    }

    // Get database statistics
    getStats() {
        return {
            totalStudents: this.tables.students.length,
            totalAttendance: this.tables.attendance.length,
            totalAlerts: this.tables.security_alerts.length
        };
    }
}

// Initialize global database instance
const db = new Database();

// Database query functions for the application

function insertStudent(firstName, lastName, middleInitial, gender, faceData) {
    return db.insert('students', {
        first_name: firstName,
        last_name: lastName,
        middle_initial: middleInitial,
        gender: gender,
        face_data: faceData,
        status: 'ACTIVE'
    });
}

function getAllStudents() {
    return db.getAll('students');
}

function getStudentById(id) {
    const results = db.select('students', { id: id });
    return results.length > 0 ? results[0] : null;
}

function insertAttendance(studentId, studentName, status) {
    return db.insert('attendance', {
        student_id: studentId,
        student_name: studentName,
        status: status,
        timestamp: new Date().toLocaleString(),
        date: new Date().toLocaleDateString()
    });
}

function getAllAttendance() {
    return db.orderBy('attendance', 'id', 'DESC');
}

function getTodayAttendance() {
    const today = new Date().toLocaleDateString();
    return db.select('attendance', { date: today });
}

function insertSecurityAlert(message, imageData) {
    return db.insert('security_alerts', {
        message: message,
        image_data: imageData,
        timestamp: new Date().toLocaleString(),
        status: 'UNRESOLVED'
    });
}

function getAllAlerts() {
    return db.orderBy('security_alerts', 'id', 'DESC');
}

function getUnresolvedAlerts() {
    return db.select('security_alerts', { status: 'UNRESOLVED' });
}

function resolveAlert(alertId) {
    return db.update('security_alerts', alertId, { status: 'RESOLVED' });
}

function getDatabaseStats() {
    return db.getStats();
}

// Face recognition simulation using face data comparison
function compareFaces(capturedFaceData, storedFaceData) {
    // In a real system, this would use actual ML face recognition
    // For simulation, we'll use a simple hash-based comparison with some randomness
    
    // Generate a simple hash from the image data
    const hash1 = simpleHash(capturedFaceData);
    const hash2 = simpleHash(storedFaceData);
    
    // Simulate 80% accuracy
    const randomFactor = Math.random();
    
    // If hashes are similar (same person enrolled) and random factor is favorable
    if (hash1 === hash2 && randomFactor > 0.2) {
        return true;
    }
    
    return false;
}

function simpleHash(str) {
    // Simple hash function for demo purposes
    let hash = 0;
    for (let i = 0; i < Math.min(str.length, 100); i++) {
        const char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
    }
    return Math.abs(hash % 1000);
}

// Recognize face from captured image
function recognizeFaceFromDatabase(capturedFaceData) {
    const students = getAllStudents();
    
    for (let student of students) {
        if (compareFaces(capturedFaceData, student.face_data)) {
            return student;
        }
    }
    
    return null; // Unknown face
}