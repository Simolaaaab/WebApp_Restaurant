# Web Applications I - Exam #2 - Restaurant App

- **Student:** s342664 Capriolo Simone

---

## API Server

- **POST `/api/sessions`**
  - **Request body:** `{ "username": "email", "password": "password" }`
  - **Response body:** User object `{ "id", "name", "mail","canDoTotp", "totpVerified" }` on success.

- **DELETE `/api/sessions/current`**
  - **Description:** Logs out the current user.
  - **Response body:** Empty.

- **GET `/api/sessions/current`**
  - **Description:** Retrieves information about the currently logged-in user.
  - **Response body:** User object or `401 Unauthorized`.

- **POST `/api/sessions/totp`**
  - **Description:** Verifies a TOTP code to elevate the current session.
  - **Request body:** `{ "code": "123456" }`
  - **Response body:** Success message.

- **GET `/api/dishes`**
  - **Description:** Retrieves static information about base dishes (costs, limits, names).
  - **Response body:** An object containing costs, limits, and base dishes arrays.

- **GET `/api/ingredients`**
  - **Description:** Retrieves the complete list of all ingredients with their properties and constraints.
  - **Response body:** An array of ingredient objects.

- **GET `/api/orders`**
  - **Description:** Retrieves the order history for the authenticated user.
  - **Response body:** An array of order objects.

- **GET `/api/orders/:orderId`**
  - **Description:** Retrieves the full details of a single order.
  - **URL Parameter:** `orderId` (integer).
  - **Response body:** A single, detailed order object including its ingredients.

- **POST `/api/orders`**
  - **Description:** Creates a new order after server-side validation.
  - **Request body:** `{ "baseDish", "size", "ingredients": [...], "totalPrice"}`
  - **Response body:** `{ "orderId": new_order_id }`

- **DELETE `/api/orders/:orderId`**
  - **Description:** Cancels an existing order (requires 2FA).
  - **URL Parameter:** `orderId` (integer).
  - **Response body:** Empty (`204 No Content`).

## Database Tables

- **Table `users`:** Stores user credentials, including hashed passwords, salts, and 2FA secrets.
- **Table `ingredients`:** Contains the list of all available ingredients, their price, and current availability.
- **Table `orders`:** Contains the main information for each order, such as the user who placed it, base dish, size, and total price.
- **Table `order_ingredients`:** A linking table to create the many-to-many relationship between orders and their selected ingredients.
- **Table `incompatibilities`:** Defines pairs of ingredients that cannot be in the same order.
- **Table `requirements`:** Defines dependencies between ingredients (e.g., ingredient A requires ingredient B).

## 2. Client-side

### React Routes

The React application is structured with the following main routes:

| Path         | Component Rendered    | Purpose                                                            | Access                  |
| :----------- | :-------------------- | :----------------------------------------------------------------- | :---------------------- |
| `/`          | `ConfiguratorLayout`  | Main page for browsing ingredients and configuring a new order.    | Public                  |
| `/orders`    | `OrdersLayout`        | Displays the authenticated user's order history.                   | Authenticated Users Only|
| `/login`     | `LoginComponent`      | Displays the authentication form.                                  | Unauthenticated Users Only|
| `/login-2fa` | `TotpFormComponent`   | Displays the form to enter a 2FA code and elevate the session.     | Authenticated Users Only|
| `*`          | `NotFoundComponent`   | A catch-all route for any non-matching URL.                        | Public                  |

### Main React Components

- **`App.jsx`**: The root component that manages global authentication state and routing.
- **`ConfiguratorLayout.jsx`**: The core component for building a new order, featuring client-side validation and user interaction logic.
- **`OrdersLayout.jsx`**: Manages the display of a user's past orders and the logic for order cancellation.
- **`NavbarComponent.jsx`**: The top navigation bar, which conditionally renders links and user information based on authentication state.
- **`LoginComponent.jsx`**: A form for user authentication (email and password).
- **`TotpFormComponent.jsx`**: A form for entering the 6-digit TOTP code for 2FA verification.

---

## 3. Overall

### Application Screenshot

A screenshot of the main order configuration page.
![Screenshot of the Order Configurator](./Screenshot.png)

### User Credentials

The plain-text passwords for the pre-loaded users are provided below for testing purposes.

| Username (Email)        | Password                    
| :---------------------- | :-------------------------- | 
| `mario.rossi@test.com`  | **password_user1**  |
| `luigi.verdi@test.com`  | **password_admin1**  |
| `anna.bianchi@test.com` | **password_user2**  | 
| `carla.neri@test.com`   | **password_admin2**  | 