'use client';

import { useState, useEffect, useTransition } from 'react';
import { getProjects, saveProject, deleteProject } from '../../actions';

export default function ProjectsPage() {
    const [projects, setProjects] = useState([]);
    const [search, setSearch] = useState('');
    const [isPending, startTransition] = useTransition();

    // Modal State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [formData, setFormData] = useState(null);

    const fetchProjects = () => {
        startTransition(async () => {
            const res = await getProjects(search);
            setProjects(res || []);
        });
    };

    useEffect(() => {
        const delaySearch = setTimeout(() => {
            fetchProjects();
        }, 300);
        return () => clearTimeout(delaySearch);
    }, [search]);

    const handleDelete = async (id) => {
        if (confirm('Are you sure you want to delete this project?')) {
            await deleteProject(id);
            fetchProjects();
        }
    };

    const openForm = (project = null) => {
        setFormData(project || { name: '', type: '3D WebGL', status: 'Draft' });
        setIsModalOpen(true);
    };

    const handleSave = async (e) => {
        e.preventDefault();
        await saveProject(formData);
        setIsModalOpen(false);
        fetchProjects();
    };

    return (
        <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
                <h1 className="admin-title">Project Management</h1>
                <button className="admin-btn" onClick={() => openForm()}>+ Create Project</button>
            </div>

            <div style={{ marginBottom: '32px' }}>
                <input
                    type="text"
                    placeholder="Search projects..."
                    className="admin-input"
                    style={{ width: '400px' }}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />
            </div>

            {isPending && projects.length === 0 ? (
                <p style={{ color: '#94a3b8' }}>Loading projects...</p>
            ) : projects.length === 0 ? (
                <p style={{ color: '#94a3b8' }}>No projects found matching your search.</p>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '24px' }}>
                    {projects.map(project => (
                        <div key={project.id} className="admin-stat-card" style={{ padding: '32px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
                                <span style={{ fontSize: '12px', background: 'rgba(255,255,255,0.1)', padding: '4px 8px', borderRadius: '4px', color: '#94a3b8' }}>
                                    {project.type}
                                </span>
                                <span className={`status-badge ${project.status === 'Live' ? 'status-active' : project.status === 'Draft' ? '' : 'status-inactive'}`}
                                    style={{ background: project.status === 'Draft' ? 'rgba(234, 179, 8, 0.1)' : undefined, color: project.status === 'Draft' ? '#eab308' : undefined, border: project.status === 'Draft' ? '1px solid rgba(234, 179, 8, 0.2)' : undefined }}>
                                    {project.status}
                                </span>
                            </div>
                            <h3 style={{ margin: '0 0 8px 0', fontSize: '20px', color: '#f8fafc' }}>{project.name}</h3>
                            <p style={{ margin: 0, color: '#64748b', fontSize: '14px', marginBottom: '24px' }}>Updated: {project.lastUpdated}</p>

                            <div style={{ display: 'flex', gap: '12px' }}>
                                <button onClick={() => openForm(project)} style={{ flex: 1, padding: '8px', background: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.1)', color: '#e2e8f0', borderRadius: '6px', cursor: 'pointer', transition: 'all 0.2s' }}>Edit</button>
                                <button onClick={() => handleDelete(project.id)} style={{ flex: 1, padding: '8px', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.2)', color: '#ef4444', borderRadius: '6px', cursor: 'pointer', transition: 'all 0.2s' }}>Delete</button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Basic Modal Implementation */}
            {isModalOpen && (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
                    <div style={{ background: '#1e293b', padding: '32px', borderRadius: '16px', width: '100%', maxWidth: '400px', border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)' }}>
                        <h2 style={{ fontSize: '20px', color: 'white', marginBottom: '24px' }}>{formData.id ? 'Edit Project' : 'Create Project'}</h2>

                        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                            <div className="admin-form-group" style={{ marginBottom: 0 }}>
                                <label className="admin-label">Project Name</label>
                                <input required className="admin-input" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />
                            </div>

                            <div style={{ display: 'flex', gap: '16px' }}>
                                <div className="admin-form-group" style={{ marginBottom: 0, flex: 1 }}>
                                    <label className="admin-label">Engine Type</label>
                                    <select className="admin-select" value={formData.type} onChange={e => setFormData({ ...formData, type: e.target.value })}>
                                        <option value="3D WebGL">3D WebGL</option>
                                        <option value="Three.js">Three.js</option>
                                        <option value="GLTF">GLTF</option>
                                        <option value="Unreal">Unreal</option>
                                        <option value="FBX">FBX</option>
                                    </select>
                                </div>
                                <div className="admin-form-group" style={{ marginBottom: 0, flex: 1 }}>
                                    <label className="admin-label">Status</label>
                                    <select className="admin-select" value={formData.status} onChange={e => setFormData({ ...formData, status: e.target.value })}>
                                        <option value="Live">Live</option>
                                        <option value="Draft">Draft</option>
                                        <option value="Archived">Archived</option>
                                    </select>
                                </div>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '16px' }}>
                                <button type="button" onClick={() => setIsModalOpen(false)} style={{ padding: '10px 16px', background: 'transparent', color: '#94a3b8', border: 'none', cursor: 'pointer' }}>Cancel</button>
                                <button type="submit" className="admin-btn">Save Project</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
}
