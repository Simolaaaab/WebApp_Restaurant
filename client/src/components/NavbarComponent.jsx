import { Navbar, Nav, Button, Badge } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';

// Importiamo le icone che ci servono
import { House, List, PersonCircle, BoxArrowRight, BoxArrowInRight, ShieldLockFill } from 'react-bootstrap-icons';

export function NavbarComponent({ user, logout }) {
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/'); // Dopo il logout, reindirizziamo alla home
  };

  return (
    // Usiamo il componente Navbar di react-bootstrap
    <Navbar bg="primary" variant="dark" expand="lg" className="px-3">

      <Navbar.Brand as={Link} to="/">
        <House className="me-2" />
        Restaurant App
      </Navbar.Brand>

      {/* Il bottone "hamburger" che appare su schermi piccoli */}
      <Navbar.Toggle aria-controls="basic-navbar-nav" />

      {/* Contenitore che collassa su schermi piccoli */}
      <Navbar.Collapse id="basic-navbar-nav">

        {/* Link di navigazione principali, allineati a sinistra */}
        <Nav className="me-auto">
          {/* Il link "I Miei Ordini" appare solo se l'utente è loggato (user non è null) */}
          {user && (
            <Nav.Link as={Link} to="/orders">
              <List className="me-1" />
              Past Orders
            </Nav.Link>
          )}
        </Nav>

        {/* Contenitore per gli elementi a destra (login/logout) */}
        <Nav>
          {/* Controlliamo se 'user' è un oggetto (utente loggato) o null (non loggato) */}
          {user ? (
            // --- SE L'UTENTE È LOGGATO ---
            <>
              <Navbar.Text className="d-flex align-items-center me-3">
                <PersonCircle className="me-1" />
                Welcome, {user.name}
              </Navbar.Text>
              {user.canDoTotp && ( 
                user.totpVerified ? (
                  <Badge bg="success" className="me-3" title="Sessione verificata con 2FA">
                    <ShieldLockFill className="me-1" /> Verified
                  </Badge>
                ) : (
                  <Button
                    variant="outline-warning"
                    size="sm"
                    className="me-3"
                    onClick={() => navigate('/login-2fa')}
                  >
                    Use 2FA
                  </Button>
                )
              )}
              <Button variant="outline-light" onClick={handleLogout}>
                <BoxArrowRight className="me-1" />
                Logout
              </Button>
            </>
          ) : (
            // --- SE L'UTENTE NON È LOGGATO ---
            (
              <Link to="/login">
                <Button variant="outline-light">
                  <BoxArrowInRight className="me-1" />
                  Login
                </Button>
              </Link>
            )
          )}
        </Nav>

      </Navbar.Collapse>
    </Navbar>
  );
}