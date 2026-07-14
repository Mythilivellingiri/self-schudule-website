import { createRoot } from 'react-dom/client';
import { setAuthTokenGetter } from '@workspace/api-client-react';

import App from './App';

import './index.css';

// Attach JWT from localStorage to every API request
setAuthTokenGetter(() => localStorage.getItem('studyflow_token'));

createRoot(document.getElementById('root')!).render(<App />);
