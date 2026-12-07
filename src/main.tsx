import { createRoot } from 'react-dom/client';
import { BrowserRouter, HashRouter } from 'react-router-dom';
import { Entry } from './entry';
import './styles.css';

const githubPages = import.meta.env.VITE_GITHUB_PAGES === 'true';
const app = githubPages
  ? <HashRouter><Entry/></HashRouter>
  : <BrowserRouter basename={import.meta.env.BASE_URL}><Entry/></BrowserRouter>;

createRoot(document.getElementById('root')!).render(app);
