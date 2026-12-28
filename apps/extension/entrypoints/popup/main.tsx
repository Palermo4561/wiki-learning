import { createRoot } from 'react-dom/client';
import './style.css';

function Popup() {
  return (
    <main>
      <h1>Wikipedia Learning</h1>
      <p>Your learning tools will appear here.</p>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<Popup />);
