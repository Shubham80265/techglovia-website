import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import AdminPortal from './AdminPortal.jsx';
import CandidatePortal from './CandidatePortal.jsx';
import './styles.css';

const path = window.location.pathname.endsWith('/') && window.location.pathname !== '/' ? window.location.pathname.slice(0,-1) : window.location.pathname;
const Root = path === '/admin' ? AdminPortal : path === '/candidate-portal' ? CandidatePortal : App;
createRoot(document.getElementById('root')).render(<React.StrictMode><Root /></React.StrictMode>);
