import AdminSidebar from '../../../components/AdminSidebar';
import { logoutAdmin } from '../actions';
import '../admin.css';

export const metadata = {
    title: 'Admin Panel',
    description: 'Manage users, projects, and files',
};

export default function AdminDashboardLayout({ children }) {
    return (
        <div className="admin-container">
            <AdminSidebar />
            <main className="admin-main">
                {children}
            </main>
        </div>
    );
}
