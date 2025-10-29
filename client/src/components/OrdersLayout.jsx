import { useState, useEffect } from 'react';
import { Card, ListGroup, Button, Spinner, Alert, Modal } from 'react-bootstrap';
import API from '../API';
import { OrderDetailsView } from './OrderDetailsView'; // Importiamo il nostro componente riutilizzabile

export function OrdersLayout({ user }) {
  // --- STATE ---
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Stato per il modale dei DETTAGLI
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  
  // Stato per il modale di CANCELLAZIONE
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [orderToCancel, setOrderToCancel] = useState(null);

  // --- LOGICA DI CARICAMENTO ---
  const loadOrders = async () => {
    try {
      setLoading(true);
      const userOrders = await API.getOrders();
      setOrders(userOrders);
      setError('');
    } catch (err) {
      setError('Impossible to load past orders.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []); // Eseguito solo al montaggio del componente

  // --- HANDLER PER I MODALI ---

  // Apre il modale dei dettagli e carica le informazioni complete dell'ordine
  const handleShowDetails = async (order) => {
    try {
        setSelectedOrder(null); // Pulisce il modale precedente
        setShowDetailsModal(true);
        const detailedOrder = await API.getOrderDetails(order.id);
        setSelectedOrder(detailedOrder);
    } catch (err) {
        setError('Impossible to load order details.');
        setShowDetailsModal(false);
    }
  };

  // Apre il modale per la cancellazione
  const handleShowCancel = (order) => {
    if (!user.totpVerified) {
      setError('You have to verify 2FA code to delete an order. Use the button on the navbar.');
      setTimeout(() => setError(''), 5000);
      return;
    }
    setOrderToCancel(order);
    setShowCancelModal(true);
    setError('');
  };

  
  const handleConfirmCancel = async () => {
    if (!orderToCancel) return;
    try {
      await API.deleteOrder(orderToCancel.id);
      setShowCancelModal(false);
      loadOrders();
    } catch (err) {
      setError(err.message || 'Errore during deleting.');
    }
  };

  // --- RENDER ---
  if (loading) return <div className="text-center"><Spinner animation="border" /></div>;

  return (
    <>
      <Card>
        <Card.Header as="h5">Past Orders</Card.Header>
        <Card.Body>
        
        {error && <Alert variant="danger" onClose={() => setError('')} dismissible>{error}</Alert>}

        {orders.length > 0 ? (
          <ListGroup variant="flush">
            {orders.map(order => (
              <ListGroup.Item key={order.id} className="d-flex justify-content-between align-items-center flex-wrap">
                <div>
                  <strong>Order #{order.id}</strong> - {order.baseDish} {order.size} - €{order.totalPrice.toFixed(2)}
                  <small className="d-block text-muted">Made on: {order.date.format('DD/MM/YYYY HH:mm')}</small>
                </div>
                <div className="mt-2 mt-md-0">
                  <Button variant="outline-info" size="sm" className="me-2" onClick={() => handleShowDetails(order)}>Details</Button>
                  <Button variant="outline-danger" size="sm" onClick={() => handleShowCancel(order)}>Delete</Button>
                </div>
              </ListGroup.Item>
            ))}
          </ListGroup>
        ) : (
          !error && <p className="text-muted">No Past orders.</p>
        )}
         </Card.Body>
      </Card>

      {/* Modale per i Dettagli dell'Ordine */}
      <Modal show={showDetailsModal} onHide={() => setShowDetailsModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title>Order Details #{selectedOrder?.id}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {selectedOrder ? <OrderDetailsView order={selectedOrder} /> : <Spinner animation="border" />}
        </Modal.Body>
      </Modal>

     {/* Modale di Cancellazione */}
     <Modal show={showCancelModal} onHide={() => setShowCancelModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title>Delete Order #{orderToCancel?.id}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {error && <Alert variant="danger">{error}</Alert>}
          <p>Are you sure you want to delete order? This is irreversible action.</p>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowCancelModal(false)}>Close</Button>
          <Button variant="danger" onClick={handleConfirmCancel}>Confirm Delete</Button>
        </Modal.Footer>
      </Modal>
    </>
  );
}