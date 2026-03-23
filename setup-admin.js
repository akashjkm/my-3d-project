const mysql = require('mysql2/promise');
const { scryptSync, randomBytes } = require('crypto');
const fs = require('fs');
const path = require('path');

async function run() {
    const envPath = path.join(__dirname, '.env.local');
    if (fs.existsSync(envPath)) {
        const env = fs.readFileSync(envPath, 'utf8');
        env.split('\n').forEach(line => {
            const match = line.match(/^([^=]+)=(.*)$/);
            if (match) {
                process.env[match[1].trim()] = match[2].trim();
            }
        });
    }

    try {
        const dbName = process.env.DB_NAME || 'my_3d_js_app';
        
        console.log('Attempting connection to MySQL...');
        const tempPool = mysql.createPool({
            host: process.env.DB_HOST || '127.0.0.1',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
            waitForConnections: true,
            connectionLimit: 1,
        });
        
        await tempPool.execute(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
        await tempPool.end();
        console.log('Database ensured.');

        const pool = mysql.createPool({
            host: process.env.DB_HOST || '127.0.0.1',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
            database: dbName,
        });
        
        // Ensure tables exist
        await pool.execute(`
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

        await pool.execute(`
            CREATE TABLE IF NOT EXISTS projects (
                id VARCHAR(255) PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                type VARCHAR(100),
                lastUpdated VARCHAR(100),
                status VARCHAR(50) DEFAULT 'Draft',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        await pool.execute(`
            CREATE TABLE IF NOT EXISTS files (
                id VARCHAR(255) PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                size VARCHAR(50),
                type VARCHAR(100),
                uploadedAt VARCHAR(100),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        console.log('Tables ensured.');

        const salt = randomBytes(16).toString('hex');
        const hash = scryptSync('admin123', salt, 64).toString('hex');
        const passwordStr = `${salt}:${hash}`;
        
        const [rows] = await pool.execute('SELECT * FROM users WHERE email = ?', ['admin@example.com']);
        
        if (rows.length > 0) {
            console.log('User exists, updating password, role, and status...');
            await pool.execute('UPDATE users SET password = ?, role = "Admin", status = "Active" WHERE email = ?', [passwordStr, 'admin@example.com']);
            console.log('User updated.');
        } else {
            console.log('User does not exist, creating...');
            await pool.execute(
                'INSERT INTO users (id, name, email, password, role, status) VALUES (?, ?, ?, ?, ?, ?)',
                ['admin_1', 'Super Admin', 'admin@example.com', passwordStr, 'Admin', 'Active']
            );
            console.log('User created.');
        }
        
        await pool.end();
        console.log('Done!');
        process.exit(0);
    } catch (e) {
        console.error('Error:', e);
        process.exit(1);
    }
}

run();
