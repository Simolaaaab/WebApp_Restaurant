'use strict';

const sqlite = require('sqlite3');
const dayjs = require('dayjs');

// Connection to DB
const db = new sqlite.Database('db.db', (err) => {
  if (err) throw err;
});

/**
 * Create a new order. Return the ID generated
 */
exports.createOrder = (userId, baseDish, size, totalPrice, date) => {
  return new Promise((resolve, reject) => {
    const sql = `
      INSERT INTO orders(user_id, base_dish, size, total_price, date)
      VALUES (?, ?, ?, ?, ?)
    `;
    db.run(sql, [userId, baseDish, size, totalPrice, date], function (err) {
      if (err) reject(err);
      else resolve(this.lastID); 
    });
  });
};

/**
 * Add ingredients of an order to the table order_ingredients
 */
exports.addIngredientsToOrder = (orderId, ingredientIds) => {
    return new Promise((resolve, reject) => {
      const sql = 'INSERT INTO order_ingredients(order_id, ingredient_id) VALUES (?, ?)';
      let completed = 0;
      let failed = false;
  
      if (ingredientIds.length === 0) return resolve();
  
      ingredientIds.forEach(ingId => {
        db.run(sql, [orderId, ingId], function (err) {
          if (err && !failed) {
            failed = true;
            return reject(err);
          }
          completed++;
          if (completed === ingredientIds.length && !failed) {
            resolve();
          }
        });
      });
    });
  };

/**
 * Return all the orders of an user,  ORDER BY date DESC
 */
exports.getOrdersByUser = (userId) => {
  return new Promise((resolve, reject) => {
    const sql = `
      SELECT * FROM orders
      WHERE user_id = ?
      ORDER BY date DESC
    `;
    db.all(sql, [userId], (err, rows) => {
      if (err) reject(err);
      else {
        const orders = rows.map((o) => ({
          id: o.id,
          baseDish: o.base_dish,
          size: o.size,
          totalPrice: o.total_price,
          date: dayjs(o.date),
        }));
        resolve(orders);
      }
    });
  });
};

/**
 * Return all the ingredients of a specific order
 */
exports.getIngredientsForOrder = (orderId) => {
  return new Promise((resolve, reject) => {
    const sql = `
      SELECT ingredients.id, ingredients.name, ingredients.price
      FROM order_ingredients
      JOIN ingredients ON order_ingredients.ingredient_id = ingredients.id
      WHERE order_id = ?
    `;
    db.all(sql, [orderId], (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
};

/**
 * Cancel an order, just record order
 */
exports.deleteOrder = (orderId, userId) => {
  return new Promise((resolve, reject) => {
    const sql = `
      DELETE FROM orders
      WHERE id = ? AND user_id = ?
    `;
    db.run(sql, [orderId, userId], function (err) {
      if (err) reject(err);
      else resolve(this.changes);
    });
  });
};

/**
 * Return all the limited ingredients used in an order (to reset avaiability)
 */
exports.getLimitedIngredientsUsed = (orderId) => {
  return new Promise((resolve, reject) => {
    const sql = `
      SELECT ingredients.id
      FROM order_ingredients
      JOIN ingredients ON order_ingredients.ingredient_id = ingredients.id
      WHERE order_id = ? AND ingredients.availability IS NOT NULL
    `;
    db.all(sql, [orderId], (err, rows) => {
      if (err) reject(err);
      else resolve(rows.map(r => r.id));
    });
  });
};
