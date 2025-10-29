import { ListGroup, Badge } from 'react-bootstrap';

// Questo componente è "stupido": riceve un ordine e lo mostra.
export function OrderDetailsView({ order }) {
  if (!order) return null;

  return (
    <>
      <h5>Order detail</h5>
      <p>
        <strong>Dish:</strong> {order.baseDish.charAt(0).toUpperCase() + order.baseDish.slice(1)} <br />
        <strong>Size:</strong> {order.size} <br />
        <strong>Total Price:</strong> <Badge bg="success">€{order.totalPrice.toFixed(2)}</Badge>
      </p>
      <h6>Ingredients:</h6>
      <ListGroup variant="flush">
        {order.ingredients && order.ingredients.length > 0 ? (
          order.ingredients.map(ing => (
            <ListGroup.Item key={ing.id}>{ing.name}</ListGroup.Item>
          ))
        ) : (
          <ListGroup.Item>No extra ingredients.</ListGroup.Item>
        )}
      </ListGroup>
    </>
  );
}