import mysql from 'mysql2/promise';
import { scryptSync, randomBytes } from 'crypto';

let pool;
let dbInitialized = false;

async function ensureDatabase() {
    const tempPool = mysql.createPool({
        host: process.env.DB_HOST || '127.0.0.1',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        waitForConnections: true,
        connectionLimit: 1,
    });
    const dbName = process.env.DB_NAME || 'my_3d_js_app';
    await tempPool.execute(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
    await tempPool.end();
}

export function getDB() {
    if (!pool) {
        pool = mysql.createPool({
            host: process.env.DB_HOST || '127.0.0.1',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
            database: process.env.DB_NAME || 'my_3d_js_app',
            waitForConnections: true,
            connectionLimit: 10,
            queueLimit: 0
        });
    }
    return pool;
}

export async function initDB() {
    if (dbInitialized) return;
    try {
        await ensureDatabase();
        const db = getDB();
        
        await db.execute(`
            CREATE TABLE IF NOT EXISTS users (
                id VARCHAR(255) PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                email VARCHAR(255) NOT NULL UNIQUE,
                password VARCHAR(255) NULL,
                role VARCHAR(50) DEFAULT 'User',
                status VARCHAR(50) DEFAULT 'Active',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        await db.execute(`
            CREATE TABLE IF NOT EXISTS projects (
                id VARCHAR(255) PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                type VARCHAR(100),
                lastUpdated VARCHAR(100),
                status VARCHAR(50) DEFAULT 'Draft',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        await db.execute(`
            CREATE TABLE IF NOT EXISTS files (
                id VARCHAR(255) PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                size VARCHAR(50),
                type VARCHAR(100),
                shape VARCHAR(100) DEFAULT 'General',
                slug VARCHAR(255) DEFAULT NULL,
                status VARCHAR(50) DEFAULT 'Draft',
                description TEXT,
                thumbnail VARCHAR(255),
                meta JSON,
                uploadedAt VARCHAR(100),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        const ensureColumns = async (sql) => {
            try {
                await db.execute(sql);
            } catch (e) {
                // Column may already exist
            }
        };

        await ensureColumns('ALTER TABLE files ADD COLUMN slug VARCHAR(255) DEFAULT NULL');
        await ensureColumns('ALTER TABLE files ADD COLUMN status VARCHAR(50) DEFAULT \'Draft\'');
        await ensureColumns('ALTER TABLE files ADD COLUMN description TEXT');
        await ensureColumns('ALTER TABLE files ADD COLUMN thumbnail VARCHAR(255)');
        await ensureColumns('ALTER TABLE files ADD COLUMN meta JSON');

        const [rows] = await db.execute('SELECT * FROM users WHERE email = ?', ['admin@example.com']);
        if (rows.length === 0) {
            const salt = randomBytes(16).toString('hex');
            const hash = scryptSync('admin123', salt, 64).toString('hex');
            const passwordStr = `${salt}:${hash}`;
            
            await db.execute(
                'INSERT INTO users (id, name, email, password, role, status) VALUES (?, ?, ?, ?, ?, ?)',
                ['admin_1', 'Super Admin', 'admin@example.com', passwordStr, 'Admin', 'Active']
            );
        }
        
        dbInitialized = true;
    } catch (err) {
        console.error('Database initialization failed:', err);
    }
}
