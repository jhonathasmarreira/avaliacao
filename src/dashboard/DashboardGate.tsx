import { useState } from 'react';
import { dashboardLiberado } from './acesso';
import { DashboardApp } from './DashboardApp';
import { SenhaDashboard } from './SenhaDashboard';

export function DashboardGate() {
  const [liberado, setLiberado] = useState(dashboardLiberado);

  if (!liberado) return <SenhaDashboard onLiberar={() => setLiberado(true)} />;
  return <DashboardApp onSair={() => setLiberado(false)} />;
}
