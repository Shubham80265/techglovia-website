import React, { Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';

const AdminPortal = lazy(() => import('./AdminPortal.jsx'));
const path = window.location.pathname.endsWith('/') && window.location.pathname !== '/' ? window.location.pathname.slice(0,-1) : window.location.pathname;
const Root = path === '/admin'
  ? <Suspense fallback={<div className="admin-screen"><div className="admin-login-card">Loading secure admin portal…</div></div>}><AdminPortal /></Suspense>
  : <App />;

createRoot(document.getElementById('root')).render(<React.StrictMode>{Root}</React.StrictMode>);
