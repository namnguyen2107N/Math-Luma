import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Entry } from './entry';
import './styles.css';

createRoot(document.getElementById('root')!).render(<BrowserRouter><Entry/></BrowserRouter>);

