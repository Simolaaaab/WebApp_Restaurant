'use strict';

const port = 3001;

// --- IMPORT MODULES---
const express = require('express');
const sqlite = require('sqlite3');
const morgan = require('morgan');
const cors = require('cors');
const { check, validationResult } = require('express-validator');

// --- IMPORT AUTHENTICATION AND SESSION ---
const passport = require('passport');
const LocalStrategy = require('passport-local');
const session = require('express-session');
const TotpStrategy = require('passport-totp').Strategy;
const base32 = require('thirty-two');

// --- IMPORT DAO AND UTILITY ---
const userDao = require('./dao-user');
const ingredientDao = require('./dao-ingredients');
const orderDao = require('./dao-orders');
// open the database
const db = new sqlite.Database('db.db', (err) => {
    if (err) throw err;
});
const dayjs = require('dayjs');

// --- COSTANT ---
const DISH_COSTS = { Small: 5, Medium: 7, Large: 9 };
const INGREDIENT_LIMITS = { Small: 3, Medium: 5, Large: 7 };

// --- INIT EXPRESS ---
const app = express();
app.use(morgan('dev'));
app.use(express.json());

// --- CONFIGURATION CORS ---
const corsOptions = {
    origin: 'http://localhost:5173',
    credentials: true,
};
app.use(cors(corsOptions));


// --- CONFIGURATION PASSPORT.JS E SESSIONI ---

// Local startegy with email and password
passport.use(new LocalStrategy(async function verify(username, password, callback) {
    const user = await userDao.getUser(username, password);
    if (!user) {
        return callback(null, false, 'Incorrect username or password');
    }
    return callback(null, user);
}));

// Strategy TOTP per 2FA
passport.use(new TotpStrategy(
    function (user, done) {
        // use the secret of user to validate token TOTP
        return done(null, base32.decode(user.secret), 30); // 30 sec
    })
);

passport.serializeUser((user, callback) => {
    callback(null, user);
});

passport.deserializeUser((user, callback) => {
    callback(null, user);
});

// Middleware to manage the session
app.use(session({
    secret: "3594948fcf5ef037b4e87311371ddb5937cc021bf9382c1306f9df384d0c8de1",
    resave: false,
    saveUninitialized: false,
}));
app.use(passport.authenticate('session'));


// --- MIDDLEWARE DI AUTENTICAZIONE PERSONALIZZATI ---

// Check if the user is loggedIN
const isLoggedIn = (req, res, next) => {
    if (req.isAuthenticated()) {
        return next();
    }
    return res.status(401).json({ error: 'Not authorized' });
};

// check if the user has verified the session with TOTP
const isTotpVerified = (req, res, next) => {
    if (req.session.totpVerified) {
        return next();
    }
    return res.status(401).json({ error: 'TOTP authentication required for this action' });
}


// --- API dishes and ingredients (qui no auth) ---

const { promisify } = require('util');

// versione promisificata di db.run che rispetta this === db
function runAsync(db, sql, params = []) {
    return promisify(db.run.bind(db))(sql, params);
}

// GET /api/ingredients 
app.get('/api/ingredients', async (req, res) => {
    try {
        const [ingredients, allIncompatibilities, allRequirements] = await Promise.all([
            ingredientDao.getAllIngredients(),
            ingredientDao.getAllIncompatibilities(), 
            ingredientDao.getAllRequirements()      
        ]);
        // now process the data, without accessing the DB
        const detailedIngredients = ingredients.map(ing => {
            const incompatibilities = allIncompatibilities
                .filter(rule => rule.ingredient1_id === ing.id || rule.ingredient2_id === ing.id)
                .map(rule => (rule.ingredient1_id === ing.id ? rule.ingredient2_id : rule.ingredient1_id));

            const requirements = allRequirements
                .filter(rule => rule.requiring_id === ing.id)
                .map(rule => rule.required_id);

            return { ...ing, incompatibilities, requirements };
        });

        res.json(detailedIngredients);

    } catch (err) {
        console.error("Detailed Error in GET /api/ingredients:", err); 
        res.status(500).json({ error: 'Database error while retrieving ingredients.' });
    }
});

// GET /api/dishes
// Return list of dishes with cost and INGREDIENT LIMITS
app.get('/api/dishes', (req, res) => {
    const dishesData = {
        costs: DISH_COSTS,
        limits: INGREDIENT_LIMITS,
        bases: ['pizza', 'pasta', 'salad']
    };
    res.json(dishesData);
});


// --- API ORDERS (qui auth) ---

// GET /api/orders
// Retunr the list of orders of the user logged
app.get('/api/orders', isLoggedIn, async (req, res) => {
    try {
        const orders = await orderDao.getOrdersByUser(req.user.id);
        res.json(orders);
    } catch (err) {
        res.status(500).json({ error: 'Database error while retrieving orders.' });
    }
});

// GET /api/orders/:orderId
// Return the deails about an order --> ingredients
app.get('/api/orders/:orderId', isLoggedIn, [check('orderId').isInt()], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(422).json({ errors: errors.array() });
    }

    try {
        // check if the user owns this order
        const userOrders = await orderDao.getOrdersByUser(req.user.id);
        const order = userOrders.find(o => o.id === parseInt(req.params.orderId));

        if (!order) {
            return res.status(404).json({ error: 'Order not found or not owned by the user.' });
        }

        const ingredients = await orderDao.getIngredientsForOrder(order.id);
        const detailedOrder = { ...order, ingredients };
        res.json(detailedOrder);
    } catch (err) {
        res.status(500).json({ error: 'Database error while retrieving order details.' });
    }
});


// POST /api/orders
// Create an order
app.post('/api/orders', isLoggedIn, [
    check('baseDish').isIn(['pizza', 'pasta', 'salad']),
    check('size').isIn(['Small', 'Medium', 'Large']),
    check('ingredients').isArray()
], async (req, res) => {
    const validationErrors = validationResult(req);
    if (!validationErrors.isEmpty()) {
        return res.status(422).json({ errors: validationErrors.array() });
    }

    const { baseDish, size, ingredients: clientIngredients } = req.body;
    const ingredientIdsArray = clientIngredients.map(i => i.id);  // I take the id to verify duplicate
    
    const clientIngredientIds = new Set(ingredientIdsArray);

    try {
        // --- FASE 1: LOAD DATA FROM SERVER ---
        const allServerIngredients = await ingredientDao.getAllIngredients();
        const allIncompatibilities = await ingredientDao.getAllIncompatibilities();
        const allRequirements = await ingredientDao.getAllRequirements();

        const serverIngredientsMap = new Map(allServerIngredients.map(i => [i.id, i]));


        // --- FASE 2: FULL VALIDATION  ---

        // Check 0: all the ingreedients sent from client exist?
        for (const id of clientIngredientIds) {
            if (!serverIngredientsMap.has(id)) {
                throw { status: 422, message: `Ingredient with ID ${id} does not exist.` };
            }
        }
        // check to avoid duplicate
        if (ingredientIdsArray.length !== clientIngredientIds.size) {
            throw { status: 422, message: 'An order cannot contain same ingredient twice.' };
        }

        // Check 1: limit ingredients for size
        if (clientIngredientIds.size > INGREDIENT_LIMITS[size]) {
            throw { status: 422, message: `Too much ingredients for the size ${size}. Max: ${INGREDIENT_LIMITS[size]}.` };
        }

        // Check 2: availability
        for (const id of clientIngredientIds) {
            const ingredient = serverIngredientsMap.get(id);
            if (ingredient.availability !== null && ingredient.availability <= 0) {
                throw { status: 422, message: `not enough '${ingredient.name}'.` };
            }
        }
        
        // Check 3: Incompatibilities
        for (const rule of allIncompatibilities) {
            if (clientIngredientIds.has(rule.ingredient1_id) && clientIngredientIds.has(rule.ingredient2_id)) {
                const name1 = serverIngredientsMap.get(rule.ingredient1_id).name;
                const name2 = serverIngredientsMap.get(rule.ingredient2_id).name;
                throw { status: 422, message: `Incompatible ingredients: '${name1}' cannot stay with '${name2}'.` };
            }
        }

        // Coheck 4: Requirements
        for (const rule of allRequirements) {
            if (clientIngredientIds.has(rule.requiring_id) && !clientIngredientIds.has(rule.required_id)) {
                const requiringName = serverIngredientsMap.get(rule.requiring_id).name;
                const requiredName = serverIngredientsMap.get(rule.required_id).name;
                throw { status: 422, message: `Ingredient'${requiringName}' requires '${requiredName}', that is not present in your order.` };
            }
        }

        // --- FASE 3: All checks are valid  ---

        // Recompute the price for security
        let calculatedPrice = DISH_COSTS[size];
        for (const id of clientIngredientIds) {
            calculatedPrice += serverIngredientsMap.get(id).price;
        }

        // Atomic Transaction
        await runAsync(db, 'BEGIN TRANSACTION');
        
        const orderId = await orderDao.createOrder(req.user.id, baseDish, size, calculatedPrice, dayjs().toISOString());
        await orderDao.addIngredientsToOrder(orderId, Array.from(clientIngredientIds));

        for (const id of clientIngredientIds) {
            if (serverIngredientsMap.get(id).availability !== null) {
                await ingredientDao.decrementAvailability(id);
            }
        }

        await runAsync(db, 'COMMIT');
        res.status(201).json({ orderId });

    } catch (err) {
        if (err.status) {
            return res.status(err.status).json({ error: err.message });
        } else {
            await runAsync(db, 'ROLLBACK');
            console.error(err); 
            return res.status(503).json({ error: 'Error from database during order creation.' });
        }
    }
});

// DELETE /api/orders/:orderId
// delete an order, reset the avaiability of ingredients --> 2FA
app.delete('/api/orders/:orderId', isLoggedIn, isTotpVerified, [check('orderId').isInt()], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(422).json({ errors: errors.array() });
    }

    const orderId = parseInt(req.params.orderId);

    

    try {

        await runAsync(db, 'BEGIN TRANSACTION');
        const ingredientsToRestore = await orderDao.getLimitedIngredientsUsed(orderId);
        const changes = await orderDao.deleteOrder(orderId, req.user.id);

        if (changes === 0) {
            await runAsync(db, 'ROLLBACK');
            return res.status(404).json({ error: 'Order not found or you are not authorized to delete it.' });
        }

        for (const ingId of ingredientsToRestore) {
            await ingredientDao.incrementAvailability(ingId);
        }

        await runAsync(db, 'COMMIT');
        res.status(204).end();
    } catch (err) {
        await runAsync(db, 'ROLLBACK');
        console.error(err);
        res.status(503).json({ error: 'Database error during order cancellation.' });
    }
});


// --- API SESSIONE (autenticazione, logout, ecc.) ---


function getClientUserInfo(req) {
    const user = req.user;
    if (!user) return null; 
    return {
        id: user.id,
        name: user.name,
        email: user.username, 
        canDoTotp: !!user.secret,
        totpVerified: req.session.totpVerified || false 
    };
}

// POST /api/sessions - Login
app.post('/api/sessions', function (req, res, next) {
    passport.authenticate('local', (err, user, info) => {
        if (err) return next(err);
        if (!user) {
            return res.status(401).json({ error: info.message || info });
        }
        req.logIn(user, (err) => {
            if (err) return next(err);
            delete req.session.method;
            req.session.totpVerified = false;
            return res.status(200).json(getClientUserInfo(req));
        });
    })(req, res, next);
});

// POST /api/sessions/totp - Verifica 2FA
app.post('/api/sessions/totp', isLoggedIn, passport.authenticate('totp'), (req, res) => {
    req.session.totpVerified = true;
    res.json({ message: 'TOTP verification successful.' });
});

// GET /api/sessions/current - Check the current session 
app.get('/api/sessions/current', (req, res) => {
    if (req.isAuthenticated()) {
        res.status(200).json(getClientUserInfo(req));
      } else {
        res.status(401).json({ error: 'Not authenticated' });
      }
    });

// DELETE /api/sessions/current - Logout
app.delete('/api/sessions/current', (req, res) => {
    req.logout(() => {
        // distrugge la sessione e cancella il cookie
        req.session.destroy(() => {
            res.status(204).end();
        });
    });
});


// activate the server
app.listen(port, (err) => {
    if (err)
        console.log(err);
    else
        console.log(`Server listening at http://localhost:${port}`);
}); 
