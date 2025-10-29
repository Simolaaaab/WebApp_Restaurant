// client/src/components/NotFoundComponent.jsx

import { Link } from 'react-router-dom';
import { Button } from 'react-bootstrap';

export function NotFoundComponent() {
  return (
    <div className="text-center mt-5">
      <h1>404 - Pagina non trovata</h1>
      <p>La risorsa che stai cercando non esiste.</p>
      <Link to="/">
        <Button variant="primary">Torna alla Home</Button>
      </Link>
    </div>
  );
}