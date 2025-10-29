import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Form, Button, Alert, Container, Card, Row, Col } from 'react-bootstrap';
import API from '../API';

export function TotpFormComponent({ onAuthSuccess }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await API.verifyTotp(code);
      // Chiamiamo la funzione passata da App.jsx per aggiornare lo stato dell'utente
      onAuthSuccess();
      navigate('/');
    } catch (err) {
      setError(err.message || '2FA code not valid.');
    }
  };

  return (
    <Row className="justify-content-center">
      <Col md={5}>
        <Card className="mt-5">
          <Card.Body>
            <Card.Title className="text-center mb-4">Verification with 2 factors (2FA)</Card.Title>
            <p className="text-center text-muted">Insert code from your authentication app.</p>
            <Form onSubmit={handleSubmit}>
              <Form.Group className="mb-3">
                <Form.Control
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  required
                  minLength={6}
                  maxLength={6}
                  placeholder="123456"
                  autoFocus
                />
              </Form.Group>
              {error && <Alert variant="danger">{error}</Alert>}
              <div className="d-grid">
                <Button variant="primary" type="submit">Verify</Button>
              </div>
            </Form>
          </Card.Body>
        </Card>
      </Col>
    </Row>
  );
}