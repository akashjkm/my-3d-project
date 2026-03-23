'use client';

export default function SettingsPage() {
    return (
        <>
            <div style={{ marginBottom: '32px' }}>
                <h1 className="admin-title">Platform Settings</h1>
                <p style={{ color: '#94a3b8', marginTop: '8px' }}>Manage your application preferences and configurations.</p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 600px)', gap: '40px' }}>
                <div style={{ background: 'rgba(30, 41, 59, 0.5)', border: '1px solid rgba(255, 255, 255, 0.05)', borderRadius: '16px', padding: '32px' }}>
                    <h2 style={{ fontSize: '20px', color: '#f8fafc', marginBottom: '24px', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '16px' }}>
                        General Settings
                    </h2>

                    <form style={{ display: 'flex', flexDirection: 'column', gap: '20px' }} onSubmit={e => e.preventDefault()}>
                        <div className="admin-form-group">
                            <label className="admin-label">Site Name</label>
                            <input type="text" className="admin-input" defaultValue="My 3D JS App" />
                        </div>

                        <div className="admin-form-group">
                            <label className="admin-label">Support Email</label>
                            <input type="email" className="admin-input" defaultValue="support@example.com" />
                        </div>

                        <div className="admin-form-group">
                            <label className="admin-label">Maintenance Mode</label>
                            <select className="admin-select" defaultValue="off">
                                <option value="off">Off - Site is live</option>
                                <option value="on">On - Show maintenance page</option>
                            </select>
                        </div>

                        <button type="submit" className="admin-btn" style={{ marginTop: '16px', alignSelf: 'flex-start' }}>Save Changes</button>
                    </form>
                </div>

                <div style={{ background: 'rgba(30, 41, 59, 0.5)', border: '1px solid rgba(255, 255, 255, 0.05)', borderRadius: '16px', padding: '32px' }}>
                    <h2 style={{ fontSize: '20px', color: '#f8fafc', marginBottom: '24px', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '16px' }}>
                        Security
                    </h2>

                    <form style={{ display: 'flex', flexDirection: 'column', gap: '20px' }} onSubmit={e => e.preventDefault()}>
                        <div className="admin-form-group">
                            <label className="admin-label">Current Password</label>
                            <input type="password" className="admin-input" placeholder="••••••••" />
                        </div>

                        <div className="admin-form-group">
                            <label className="admin-label">New Password</label>
                            <input type="password" className="admin-input" placeholder="••••••••" />
                        </div>

                        <button type="submit" className="admin-btn" style={{ marginTop: '16px', alignSelf: 'flex-start', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.2)', color: '#ef4444' }}>
                            Update Password
                        </button>
                    </form>
                </div>
            </div>
        </>
    );
}
