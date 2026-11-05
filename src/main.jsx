import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import Landing from './site/Landing.jsx';

createRoot(document.getElementById('root')).render(<StrictMode><Landing /></StrictMode>);
