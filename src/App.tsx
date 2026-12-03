import { AppShell } from './components/shell/AppShell';
import { AppStateProvider } from './context/AppStateProvider';

export function App() {
  return (
    <AppStateProvider>
      <AppShell />
    </AppStateProvider>
  );
}
