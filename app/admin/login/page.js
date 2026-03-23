'use client';

import { useTransition, useState } from 'react';
import { loginAdmin } from '../actions';
import '../admin.css';

export default function AdminLogin() {
    const [error, setError] = useState('');
    const [isPending, startTransition] = useTransition();

    const handleAction = (formData) => {
        setError('');
        startTransition(async () => {
            const res = await loginAdmin(formData);
            if (res?.error) {
                setError(res.error);
            }
        });
    };

    return (
        <div className="login-container">
            <div className="login-card">
                <h1 className="login-title">Admin Access</h1>
                <p className="login-subtitle">Sign in to manage your 3D platform</p>

                {error && <div className="error-message">{error}</div>}

                <form action={handleAction} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    <div className="admin-form-group" style={{ marginBottom: 0 }}>
                        <label className="admin-label">Email</label>
                        <input
                            name="email"
                            type="email"
                            required
                            defaultValue="admin@example.com"
                            className="admin-input"
                            placeholder="admin@example.com"
                        />
                    </div>
                    <div className="admin-form-group" style={{ marginBottom: 0 }}>
                        <label className="admin-label">Password</label>
                        <input
                            name="password"
                            type="password"
                            required
                            defaultValue="admin123"
                            className="admin-input"
                            placeholder="••••••••"
                        />
                    </div>
                    <button
                        type="submit"
                        className="admin-btn"
                        disabled={isPending}
                        style={{ marginTop: '12px' }}
                    >
                        {isPending ? 'Signing in...' : 'Sign In To Dashboard'}
                    </button>
                </form>
            </div>
        </div>
    );
}
