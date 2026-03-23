'use client';

import { useState, useEffect, useTransition } from 'react';
import { getUsers, saveUser, deleteUser } from '../../actions';
import '../../admin.css';

export default function UsersPage() {
    const [users, setUsers] = useState([]);
    const [isPending, startTransition] = useTransition();
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [search, setSearch] = useState('');
    const [filterRole, setFilterRole] = useState('All');

    // Modal State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [formData, setFormData] = useState(null);

    const fetchUsers = () => {
        startTransition(async () => {
            const res = await getUsers(page, 5, search, filterRole);
            setUsers(res.data || []);
            setTotalPages(res.totalPages || 1);
        });
    };

    useEffect(() => {
        const delaySearch = setTimeout(() => {
            fetchUsers();
        }, 300);
        return () => clearTimeout(delaySearch);
    }, [page, search, filterRole]);

    const handleDelete = async (id) => {
        if (confirm('Are you sure you want to delete this user?')) {
            await deleteUser(id);
            fetchUsers();
        }
    };

    const openForm = (user = null) => {
        setFormData(user || { name: '', email: '', role: 'User', status: 'Active' });
        setIsModalOpen(true);
    };

    const handleSave = async (e) => {
        e.preventDefault();
        await saveUser(formData);
        setIsModalOpen(false);
        fetchUsers();
    };

    return (
        <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
                <h1 className="admin-title">User Management</h1>
                <button onClick={() => openForm()} className="admin-btn">+ Add New User</button>
            </div>

            <div style={{ display: 'flex', gap: '16px', marginBottom: '24px' }}>
                <input
                    type="text"
                    placeholder="Search by name or email..."
                    className="admin-input"
                    style={{ width: '300px' }}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
                <select
                    className="admin-select"
                    value={filterRole}
                    onChange={(e) => setFilterRole(e.target.value)}
                >
                    <option value="All">All Roles</option>
                    <option value="Admin">Admin</option>
                    <option value="Creator">Creator</option>
                    <option value="User">User</option>
                </select>
            </div>

            <div className="admin-table-container">
                <table className="admin-table">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Name</th>
                            <th>Email</th>
                            <th>Role</th>
                            <th>Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {isPending && users.length === 0 ? (
                            <tr><td colSpan="6" style={{ textAlign: 'center', padding: '40px' }}>Loading...</td></tr>
                        ) : users.length === 0 ? (
                            <tr><td colSpan="6" style={{ textAlign: 'center', padding: '40px' }}>No users found.</td></tr>
                        ) : (
                            users.map(user => (
                                <tr key={user.id}>
                                    <td style={{ color: '#94a3b8' }}>#{user.id}</td>
                                    <td style={{ fontWeight: 500, color: '#f8fafc' }}>{user.name}</td>
                                    <td>{user.email}</td>
                                    <td>
                                        <span style={{ background: 'rgba(255,255,255,0.1)', padding: '4px 10px', borderRadius: '6px', fontSize: '13px' }}>
                                            {user.role}
                                        </span>
                                    </td>
                                    <td>
                                        <span className={`status-badge ${user.status === 'Active' ? 'status-active' : 'status-inactive'}`}>
                                            {user.status}
                                        </span>
                                    </td>
                                    <td>
                                        <button onClick={() => openForm(user)} style={{ background: 'none', border: 'none', color: '#3b82f6', cursor: 'pointer', marginRight: '12px' }}>Edit</button>
                                        <button onClick={() => handleDelete(user.id)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer' }}>Delete</button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Pagination Container */}
            {totalPages > 1 && (
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '24px' }}>
                    <button
                        disabled={page === 1}
                        onClick={() => setPage(page - 1)}
                        style={{ padding: '8px 16px', background: 'rgba(30,41,59,0.8)', color: '#f8fafc', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', cursor: page === 1 ? 'not-allowed' : 'pointer', opacity: page === 1 ? 0.5 : 1 }}
                    >
                        Prev
                    </button>
                    <div style={{ display: 'flex', alignItems: 'center', padding: '0 12px', color: '#94a3b8' }}>
                        Page {page} of {totalPages}
                    </div>
                    <button
                        disabled={page === totalPages}
                        onClick={() => setPage(page + 1)}
                        style={{ padding: '8px 16px', background: 'rgba(30,41,59,0.8)', color: '#f8fafc', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', cursor: page === totalPages ? 'not-allowed' : 'pointer', opacity: page === totalPages ? 0.5 : 1 }}
                    >
                        Next
                    </button>
                </div>
            )}

            {/* Basic Modal Implementation */}
            {isModalOpen && (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
                    <div style={{ background: '#1e293b', padding: '32px', borderRadius: '16px', width: '100%', maxWidth: '400px', border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)' }}>
                        <h2 style={{ fontSize: '20px', color: 'white', marginBottom: '24px' }}>{formData.id ? 'Edit User' : 'Add New User'}</h2>

                        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                            <div className="admin-form-group" style={{ marginBottom: 0 }}>
                                <label className="admin-label">Full Name</label>
                                <input required className="admin-input" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />
                            </div>
                            <div className="admin-form-group" style={{ marginBottom: 0 }}>
                                <label className="admin-label">Email</label>
                                <input type="email" required className="admin-input" value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} />
                            </div>
                            <div style={{ display: 'flex', gap: '16px' }}>
                                <div className="admin-form-group" style={{ marginBottom: 0, flex: 1 }}>
                                    <label className="admin-label">Role</label>
                                    <select className="admin-select" value={formData.role} onChange={e => setFormData({ ...formData, role: e.target.value })}>
                                        <option value="Admin">Admin</option>
                                        <option value="Creator">Creator</option>
                                        <option value="User">User</option>
                                    </select>
                                </div>
                                <div className="admin-form-group" style={{ marginBottom: 0, flex: 1 }}>
                                    <label className="admin-label">Status</label>
                                    <select className="admin-select" value={formData.status} onChange={e => setFormData({ ...formData, status: e.target.value })}>
                                        <option value="Active">Active</option>
                                        <option value="Inactive">Inactive</option>
                                    </select>
                                </div>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '16px' }}>
                                <button type="button" onClick={() => setIsModalOpen(false)} style={{ padding: '10px 16px', background: 'transparent', color: '#94a3b8', border: 'none', cursor: 'pointer' }}>Cancel</button>
                                <button type="submit" className="admin-btn">Save Changes</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
}
