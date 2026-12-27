import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { DashboardGate } from './dashboard/DashboardGate';
import './index.css';
import './dashboard/dashboard.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DashboardGate />
  </StrictMode>
);
