// client/src/components/ConfiguratorLayout.jsx

import { useState, useEffect } from 'react';
import { Row, Col, Card, Form, ListGroup, Button, Badge, Spinner, Alert, OverlayTrigger, Tooltip } from 'react-bootstrap';
import API from '../API';

export function ConfiguratorLayout({ loggedIn }) {
  const [allIngredients, setAllIngredients] = useState([]);
  const [dishInfo, setDishInfo] = useState({ costs: {}, limits: {}, bases: [] });
  const [order, setOrder] = useState({ base: 'pizza', size: 'Small', ingredients: [] });
  const [totalPrice, setTotalPrice] = useState(0);

  const [loading, setLoading] = useState(true);
  const [validation, setValidation] = useState({ isValid: true, messages: [] });
  const [submitError, setSubmitError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const fetchIngredients = async () => {
    try {
      const ingredientsData = await API.getIngredients();
      setAllIngredients(ingredientsData);
    } catch (err) {
      console.error("Failed to re-fetch ingredients", err);
    }
  };

  useEffect(() => {
    const fetchInitialData = async () => {
      setLoading(true);
      try {
        const [ingredientsData, dishesData] = await Promise.all([API.getIngredients(), API.getDishes()]);
        setAllIngredients(ingredientsData);
        setDishInfo(dishesData);
      } catch (err) {
        setSubmitError('Impossible to load data from menu.');
      } finally {
        setLoading(false);
      }
    };
    fetchInitialData();
  }, []);

  useEffect(() => {
    const baseCost = dishInfo.costs[order.size] || 0;
    const ingredientsCost = order.ingredients.reduce((sum, ing) => sum + ing.price, 0);
    setTotalPrice(baseCost + ingredientsCost);
  }, [order, dishInfo.costs]);

  useEffect(() => {
    const messages = [];
    const selectedIds = new Set(order.ingredients.map(i => i.id));
    let isValid = true;

    for (const ing1 of order.ingredients) {
      for (const ing2 of order.ingredients) {
        if (ing1.id < ing2.id && ing1.incompatibilities.includes(ing2.id)) {
          messages.push(`Error: '${ing1.name}' and '${ing2.name}' are incompatible.`);
          isValid = false;
        }
      }
    }

    for (const ing of order.ingredients) {
      for (const reqId of ing.requirements) {
        if (!selectedIds.has(reqId)) {
          const requiredIngredient = allIngredients.find(i => i.id === reqId);
          if (requiredIngredient) {
            messages.push(`Warning: '${ing.name}' requires '${requiredIngredient.name}'.`);
            isValid = false;
          }
        }
      }
    }
    setValidation({ isValid, messages });
  }, [order.ingredients, allIngredients]);

  const handleAddIngredient = (ingredientToAdd) => {
    setOrder(o => ({ ...o, ingredients: [...o.ingredients, ingredientToAdd] }));
  };

  {/*const handleRemoveIngredient = (ingredientToRemove) => {
    // non puo toglierlo se e dipendenza!!!
    setOrder(o => ({ ...o, ingredients: o.ingredients.filter(i => i.id !== ingredientToRemove.id) }));
  };*/}
  const handleRemoveIngredient = (ingredientToRemove) => {
    // Controlla se l'ingrediente che vogliamo rimuovere è richiesto da un altro ingrediente GIÀ nell'ordine
    const ingRequired = order.ingredients.find(ing => ing.requirements.includes(ingredientToRemove.id));

    if (!!ingRequired) {
      setSubmitError(`Impossible to delete '${ingredientToRemove.name}', is required by '${ingRequired.name}'.`);
      setTimeout(() => setSubmitError(''), 4000); 
      return;
    }
    setOrder(o => ({ ...o, ingredients: o.ingredients.filter(i => i.id !== ingredientToRemove.id) }));
  };

  
  const handleSizeChange = (newSize) => {
    if (order.ingredients.length > dishInfo.limits[newSize]) {
      setSubmitError(`Impossible to change size: you have too many ingredients.`);
      setTimeout(() => setSubmitError(''), 4000);
    } else {
      setOrder(o => ({ ...o, size: newSize }));
    }
  };
  
  const handleSubmitOrder = async () => {
    setSubmitError('');
    setSuccessMessage('');
    try {
      const orderToSend = { baseDish: order.base, size: order.size, ingredients: order.ingredients };
      await API.createOrder(orderToSend);
      setSuccessMessage("Order submitted correctly!");
      fetchIngredients();
      setOrder({ base: 'pizza', size: 'Small', ingredients: [] });
    } catch (err) {
      setSubmitError(err.message || "Error during submitting order.");
      if (err.message.includes('not enough')) {
        fetchIngredients();
      }
    }
  };

  if (loading) return <div className="text-center"><Spinner animation="border" /> <p>Loading menu...</p></div>;
  if (submitError && !allIngredients.length) return <Alert variant="danger">{submitError}</Alert>;

  const isOrderSubmittable = loggedIn && validation.isValid && order.ingredients.length > 0;

  return (
    <Row>
      <Col md={5}>
        <Card>
          <Card.Header as="h5">Ingredients</Card.Header>
          <ListGroup variant="flush" style={{ maxHeight: '70vh', overflowY: 'auto' }}>
            {allIngredients.map(ing => {
              const isSelected = order.ingredients.some(i => i.id === ing.id);
              const limitReached = order.ingredients.length >= dishInfo.limits[order.size];
              const incompatibleIngredient = order.ingredients.find(selIng => ing.incompatibilities.includes(selIng.id));
              const isIncompatible = !!incompatibleIngredient; 
              const isUnavailable = ing.availability !== null && ing.availability <= 0;
              const isDisabled = isSelected || limitReached || isIncompatible || isUnavailable;
              
              let tooltipMsg;
              if (isSelected) {
                tooltipMsg = 'Ingredient already add.';
              } else if (limitReached) {
                tooltipMsg = `Limit of  ${dishInfo.limits[order.size]} ingredients reached.`;
              } else if (incompatibleIngredient) {
                // Se abbiamo trovato un ingrediente incompatibile, usiamo il suo nome!
                tooltipMsg = `Incompatible with '${incompatibleIngredient.name}'.`;
              } else if (isUnavailable) {
                tooltipMsg = 'Ingredient finished.';
              } else {
                tooltipMsg = `Add ${ing.name}`;
              }

              return (
                <ListGroup.Item key={ing.id} className="d-flex justify-content-between align-items-center">
                  <div>
                    {ing.name} <Badge pill bg="secondary">€{ing.price.toFixed(2)}</Badge>
                    {ing.availability !== null && <Badge pill bg={ing.availability > 0 ? 'info' : 'danger'} className="ms-1">Avai: {ing.availability}</Badge>}
                  </div>
                  <OverlayTrigger placement="left" overlay={<Tooltip id={`tooltip-${ing.id}`}>{tooltipMsg}</Tooltip>}>
                    <span>
                      <Button variant="outline-primary" size="sm" onClick={() => handleAddIngredient(ing)} disabled={isDisabled}>
                        <i className="bi bi-plus-lg"></i>
                      </Button>
                    </span>
                  </OverlayTrigger>
                </ListGroup.Item>
              );
            })}
          </ListGroup>
        </Card>
      </Col>

      <Col md={7}>
        <Card>
          <Card.Header as="h5" className="d-flex justify-content-between align-items-center">
            Configure your Order
            <Badge bg="success" style={{ fontSize: '1.1rem' }}>Total: €{totalPrice.toFixed(2)}</Badge>
          </Card.Header>
          <Card.Body>
            {submitError && <Alert variant="danger" onClose={() => setSubmitError('')} dismissible>{submitError}</Alert>}
            {successMessage && <Alert variant="success" onClose={() => setSuccessMessage('')} dismissible>{successMessage}</Alert>}
            
            <Form>
              <Row>
                <Col>
                  <Form.Group className="mb-3">
                    <Form.Label>Base Dish</Form.Label>
                    <Form.Select value={order.base} onChange={e => setOrder(o => ({ ...o, base: e.target.value, ingredients: [] }))}>
                      {dishInfo.bases.map(b => <option key={b} value={b}>{b.charAt(0).toUpperCase() + b.slice(1)}</option>)}
                    </Form.Select>
                  </Form.Group>
                </Col>
                <Col>
                  <Form.Group className="mb-3">
                    <Form.Label>Size</Form.Label>
                    <Form.Select value={order.size} onChange={e => handleSizeChange(e.target.value)}>
                      {Object.keys(dishInfo.costs).map(s => <option key={s} value={s}>{s}</option>)}
                    </Form.Select>
                  </Form.Group>
                </Col>
              </Row>
            </Form>
            <hr />
            <h6>Ingredients selected ({order.ingredients.length}/{dishInfo.limits[order.size]})</h6>
            {order.ingredients.length > 0 ? (
              <ListGroup>
                {order.ingredients.map(ing => (
                  <ListGroup.Item key={'selected-' + ing.id} className="d-flex justify-content-between align-items-center">
                    {ing.name}
                    <Button variant="outline-danger" size="sm" onClick={() => handleRemoveIngredient(ing)}>
                      <i className="bi bi-trash"></i>
                    </Button>
                  </ListGroup.Item>
                ))}
              </ListGroup>
            ) : (<p className="text-muted">No ingredients added.</p>)}
            
            <div className="mt-3">
              {validation.messages.length > 0 && (
                <Alert variant={!validation.isValid ? 'warning' : 'info'}>
                  <strong>Check your order:</strong>
                  <ul className="mb-0">
                    {validation.messages.map((msg, index) => <li key={index}>{msg}</li>)}
                  </ul>
                </Alert>
              )}
            </div>
            
            <div className="d-grid mt-4">
              <Button variant="primary" size="lg" onClick={handleSubmitOrder} disabled={!isOrderSubmittable}>
                {loggedIn ? (isOrderSubmittable ? "Submit order" : "Modify your order") : "Login needed to submit order"}
              </Button>
            </div>
          </Card.Body>
        </Card>
      </Col>
    </Row>
  );
}