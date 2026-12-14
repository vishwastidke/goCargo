import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import LandingPage from './LandingPage';
import { DEMO_ENABLED } from './config/demo.js';
import { demoLogin } from './store/AuthSlice.js';
import { getHomePath } from './config/roleHome.js';

const DEMO_ROLE = {
  EXPORTER: 'shipper',
  SHIPPER: 'shipper',
  CONSOLIDATOR: 'lsp',
  LSP: 'lsp',
  ADMIN: 'admin',
};
const HOME = { SHIPPER: '/bookings', LSP: '/containers', ADMIN: '/admin' };

export default function App() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  async function handleDemoLogin(landingRole) {
    const role = DEMO_ROLE[String(landingRole).toUpperCase()];
    if (!role) throw new Error('Unknown demo role');
    const userData = await dispatch(demoLogin(role)).unwrap();
    queryClient.clear();

    navigate(getHomePath(userData), { replace: true });
  }

  return <LandingPage onDemoLogin={DEMO_ENABLED ? handleDemoLogin : undefined} />;
}
