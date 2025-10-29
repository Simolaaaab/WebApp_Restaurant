import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import API from './API';

import { Container, Row, Col, Alert, Spinner } from 'react-bootstrap';
import { NavbarComponent } from './components/NavbarComponent';
import { ConfiguratorLayout } from './components/ConfiguratorLayout';
import { LoginComponent } from './components/LoginComponent';
import { NotFoundComponent } from './components/NotFoundComponent';
import { OrdersLayout } from './components/OrdersLayout';
import { TotpFormComponent } from './components/TotpFormComponent';

import './App.css';

function App() {
  // Stato per l'utente: undefined = non so ancora, null = non loggato, object = loggato
  const [user, setUser] = useState(undefined);
  const [loadingUser, setLoadingUser] = useState(true);
  const [message, setMessage] = useState('');

  // useEffect per controllare se c'è una sessione attiva all'avvio
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const userInfo = await API.getUserInfo();
        setUser(userInfo);
      } catch (err) {
        setUser(null); // Se getUserInfo fallisce, sappiamo che l'utente non è loggato
      }
      setLoadingUser(false); // In ogni caso, abbiamo finito di controllare
    };
    checkAuth();
  }, []);

  const handleLogin = async (credentials) => {
    try {
      const user = await API.login(credentials);
      setUser(user);
      setMessage({ msg: `Welcome, ${user.name}!`, type: 'success' });
      return true;
    } catch (err) {
      setUser(null);
      setMessage({ msg: err.message || 'Wrong credentials.', type: 'danger' });
      return false;
    }
  };

  const handleAuthSuccess = async () => {
    try {
      const userInfo = await API.getUserInfo(); 
      setUser(userInfo);
      setMessage({ msg: '2FA Verification completed.', type: 'success' });
    } catch (err) {
      handleLogout();
    }
  };

  const handleLogout = async () => {
    await API.logout();
    setUser(null);
    setMessage({ msg: 'Logout succeded.', type: 'info' });
  };

  // Se stiamo ancora verificando chi è l'utente, mostriamo uno spinner a tutta pagina
  if (loadingUser) {
    return <Container className="vh-100 d-flex justify-content-center align-items-center"><Spinner animation="border" /></Container>;
  }

  return (
    <BrowserRouter>
      <NavbarComponent user={user} logout={handleLogout} />
      
      {/* Il contenuto principale dell'app è in un Container standard, che si centra e ha una larghezza massima */}
      <Container className="mt-3">
        <Row>
          <Col>
            {message && <Alert variant={message.type} onClose={() => setMessage('')} dismissible>{message.msg}</Alert>}
            <Routes>
              {/* Le rotte ora usano 'user' (truthy/falsy) per il rendering condizionale */}
              <Route path="/" element={<ConfiguratorLayout loggedIn={!!user} />} />
              <Route path="/orders" element={user ? <OrdersLayout user={user} /> : <Navigate to="/login" replace />} />
              <Route path="/login" element={!user ? <LoginComponent login={handleLogin} /> : <Navigate to="/" replace />} />
              <Route path="/login-2fa"
                element={
                  user ? <TotpFormComponent onAuthSuccess={handleAuthSuccess} /> : <Navigate to="/login" replace />
                }
              />
              <Route path="*" element={<NotFoundComponent />} />
            </Routes>
          </Col>
        </Row>
      </Container>
    </BrowserRouter>
  );
}

export default App;