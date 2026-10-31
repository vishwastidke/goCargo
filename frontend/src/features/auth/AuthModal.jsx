import Modal from '../../components/ui/Modal';
import LoginForm from './components/LoginForm';
import SignupForm from './components/SignupForm';
const TITLES = { login: 'Log in', signup: 'Create account' };

export default function AuthModal({ mode, onClose, onModeChange }) {
  return (
    <Modal isOpen={!!mode} onClose={onClose} title={TITLES[mode]}>
      {mode === 'login' && <LoginForm onSwitch={() => onModeChange('signup')} />}
      {mode === 'signup' && <SignupForm onSwitch={() => onModeChange('login')} />}
    </Modal>
  );
}
