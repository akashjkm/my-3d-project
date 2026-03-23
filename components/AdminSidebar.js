'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { logoutAdmin } from '../app/admin/actions';

export default function AdminSidebar() {
    const pathname = usePathname();

    const navItems = [
        { label: 'Dashboard', path: '/admin', icon: '📊' },
        { label: 'Models', path: '/admin/models', icon: '🧊' }, 
        { label: 'Orders', path: '/admin/orders', icon: '🛒' },
        { label: 'Users', path: '/admin/users', icon: '👥' },
        { label: 'Files & Uploads', path: '/admin/files', icon: '📁' },
        { label: 'Settings', path: '/admin/settings', icon: '⚙️' },
    ];

    return (
        <aside className="admin-sidebar">
            <div className="admin-logo">
                Admin Panel
            </div>

            <nav className="admin-nav">
                {navItems.map((item) => {
                    const isActive =
                        pathname === item.path ||
                        (pathname.startsWith(item.path) && item.path !== '/admin');

                    return (
                        <Link
                            key={item.path}
                            href={item.path}
                            className={`admin-nav-item ${isActive ? 'active' : ''}`}
                        >
                            <span className="admin-nav-icon">{item.icon}</span>
                            {item.label}
                        </Link>
                    );
                })}

                <form action={logoutAdmin} className="admin-logout-form">
                    <button type="submit" className="admin-nav-item admin-logout-btn">
                        <span className="admin-nav-icon">🔒</span>
                        Logout
                    </button>
                </form>
            </nav>

            <div style={{ marginTop: 'auto', padding: '16px 0', fontSize: '13px', color: '#64748b' }}>
                v1.0.0 &copy; 2026
            </div>
        </aside>
    );
}