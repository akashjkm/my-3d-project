'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getDB, initDB } from '../../lib/db';

const DEFAULT_STATS = {
  revenue: '$8,490',
};

export async function loginAdmin(formData) {
  const email = formData.get('email')?.toString().trim();
  const password = formData.get('password')?.toString().trim();

  if (email === 'admin@example.com' && password === 'admin123') {
    (await cookies()).set('adminToken', 'super-secret-token', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    });

    redirect('/admin');
  }

  return { error: 'Invalid email or password' };
}

export async function logoutAdmin() {
  (await cookies()).delete('adminToken');
  redirect('/admin/login');
}

// ------ Dashboard Stats ------ //
export async function getDashboardStats() {
  await initDB();
  const pool = getDB();

  const [userRows] = await pool.execute('SELECT COUNT(*) as count FROM users');
  const [projectRows] = await pool.execute(
    'SELECT COUNT(*) as count FROM projects WHERE status = ?',
    ['Live']
  );
  const [fileRows] = await pool.execute('SELECT COUNT(*) as count FROM files');

  return {
    totalUsers: userRows[0].count,
    activeProjects: projectRows[0].count,
    totalFiles: fileRows[0].count,
    revenue: DEFAULT_STATS.revenue,
  };
}

export async function getRecentActivity() {
  return [
    { id: 1, user: 'Alice Smith', action: 'Uploaded new 3D model', date: '2 mins ago', status: 'Success' },
    { id: 2, user: 'John Doe', action: 'Registered account', date: '1 hour ago', status: 'Verified' },
    { id: 3, user: 'Sarah Lee', action: 'Failed payment', date: '3 hours ago', status: 'Failed' },
    { id: 4, user: 'Michael Brown', action: 'Updated project settings', date: 'Yesterday', status: 'Complete' },
  ];
}

// ------ User CRUD ------ //
export async function getUsers(page = 1, limit = 5, search = '', roleFilter = '') {
  await initDB();
  const pool = getDB();
  const start = (page - 1) * limit;

  let query = 'SELECT id, name, email, role, status FROM users WHERE 1=1';
  const params = [];

  if (search) {
    query += ' AND (name LIKE ? OR email LIKE ?)';
    const likeSearch = `%${search}%`;
    params.push(likeSearch, likeSearch);
  }

  if (roleFilter && roleFilter !== 'All') {
    query += ' AND role = ?';
    params.push(roleFilter);
  }

  const countQuery = query.replace(
    'SELECT id, name, email, role, status',
    'SELECT COUNT(*) as total'
  );

  const [countRows] = await pool.execute(countQuery, params);
  const total = countRows[0].total;

  query += ` LIMIT ${limit} OFFSET ${start}`;
  const [rows] = await pool.query(query, params);

  const totalPages = Math.ceil(total / limit) || 1;

  return { data: rows, total, totalPages, currentPage: page };
}

export async function saveUser(userData) {
  await initDB();
  const pool = getDB();

  if (userData.id) {
    await pool.execute(
      'UPDATE users SET name = ?, email = ?, role = ?, status = ? WHERE id = ?',
      [userData.name, userData.email, userData.role, userData.status, userData.id]
    );
  } else {
    const id = Date.now().toString();
    await pool.execute(
      'INSERT INTO users (id, name, email, role, status) VALUES (?, ?, ?, ?, ?)',
      [id, userData.name, userData.email, userData.role, userData.status]
    );
  }

  return { success: true };
}

export async function deleteUser(id) {
  await initDB();
  const pool = getDB();
  await pool.execute('DELETE FROM users WHERE id = ?', [id]);
  return { success: true };
}

// ------ Project CRUD ------ //
export async function getProjects(search = '') {
  await initDB();
  const pool = getDB();

  let query = 'SELECT * FROM projects';
  const params = [];

  if (search) {
    query += ' WHERE name LIKE ? OR type LIKE ?';
    const likeSearch = `%${search}%`;
    params.push(likeSearch, likeSearch);
  }

  const [rows] = await pool.execute(query, params);
  return rows;
}

export async function saveProject(projectData) {
  await initDB();
  const pool = getDB();

  if (projectData.id) {
    await pool.execute(
      'UPDATE projects SET name = ?, type = ?, lastUpdated = ?, status = ? WHERE id = ?',
      [projectData.name, projectData.type, projectData.lastUpdated, projectData.status, projectData.id]
    );
  } else {
    const id = Date.now().toString();
    const lastUpdated = 'Just now';

    await pool.execute(
      'INSERT INTO projects (id, name, type, lastUpdated, status) VALUES (?, ?, ?, ?, ?)',
      [id, projectData.name, projectData.type, lastUpdated, projectData.status]
    );
  }

  return { success: true };
}

export async function deleteProject(id) {
  await initDB();
  const pool = getDB();
  await pool.execute('DELETE FROM projects WHERE id = ?', [id]);
  return { success: true };
}

// ------ File CRUD ------ //
export async function getFiles() {
  await initDB();
  const pool = getDB();
  const [rows] = await pool.execute('SELECT * FROM files');
  return rows;
}

export async function deleteFile(id) {
  await initDB();
  const pool = getDB();
  await pool.execute('DELETE FROM files WHERE id = ?', [id]);
  return { success: true };
}
