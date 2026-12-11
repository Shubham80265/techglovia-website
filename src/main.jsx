import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import AdminPortal from './AdminPortal.jsx';
import './styles.css';

const Root = (window.location.pathname === '/admin' || window.location.pathname === '/admin/') ? AdminPortal : App;
createRoot(document.getElementById('root')).render(<React.StrictMode><Root /></React.StrictMode>);
