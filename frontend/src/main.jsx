import { createRoot } from 'react-dom/client';
import './index.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import { Provider } from 'react-redux';
import store from './store/store.js';
import { setOnAuthFailure } from './api/api.js';
import { clearUser } from './store/AuthSlice.js';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import Home from './LandingPage.jsx';
import CheckEmail from './features/auth/pages/CheckEmail.jsx';
import VerifyEmail from './features/auth/pages/VerifyEmail.jsx';
import ApprovalStatus from './features/auth/pages/ApprovalStatus.jsx';
import Toaster from './components/ui/Toaster.jsx';
import Shell from './components/layout/Shell.jsx';
import Profile from './features/profile/pages/Profile.jsx';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './app/queryClient.js';
import { router } from './app/router.jsx';
setOnAuthFailure(() => store.dispatch(clearUser()));

createRoot(document.getElementById('root')).render(
  <Provider store={store}>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster />
    </QueryClientProvider>
  </Provider>,
);
