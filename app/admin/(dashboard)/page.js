import { getDashboardStats, getRecentActivity } from '../actions';
import '../admin.css';

export default async function AdminDashboard() {
    const stats = await getDashboardStats();
    const activity = await getRecentActivity();

    return (
        <>
            <h1 className="admin-title" style={{ marginBottom: '32px' }}>Dashboard</h1>

            <div className="admin-stats-grid">
                <div className="admin-stat-card">
                    <div className="stat-title">Total Users</div>
                    <div className="stat-value">{stats.totalUsers}</div>
                </div>
                <div className="admin-stat-card">
                    <div className="stat-title">Active Projects</div>
                    <div className="stat-value">{stats.activeProjects}</div>
                </div>
                <div className="admin-stat-card">
                    <div className="stat-title">Total Files</div>
                    <div className="stat-value">{stats.totalFiles}</div>
                </div>
                <div className="admin-stat-card">
                    <div className="stat-title">Est. Revenue</div>
                    <div className="stat-value">{stats.revenue}</div>
                </div>
            </div>

            <h2 style={{ fontSize: '24px', fontWeight: 600, color: '#f8fafc', marginBottom: '24px' }}>Recent Activity</h2>

            <div className="admin-table-container">
                <table className="admin-table">
                    <thead>
                        <tr>
                            <th>User</th>
                            <th>Action</th>
                            <th>Date</th>
                            <th>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {activity.map(act => (
                            <tr key={act.id}>
                                <td>{act.user}</td>
                                <td>{act.action}</td>
                                <td>{act.date}</td>
                                <td>
                                    <span className={`status-badge ${act.status === 'Failed' ? 'status-inactive' : 'status-active'}`}>
                                        {act.status}
                                    </span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </>
    );
}
