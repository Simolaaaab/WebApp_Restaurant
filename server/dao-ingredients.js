'use strict';

const sqlite = require('sqlite3');

// Connection to DB
const db = new sqlite.Database('db.db', (err) => {
  if (err) throw err;
});

/**
 * Return the list of ingredients with name, price and avaiability
 */
exports.getAllIngredients = () => {
  return new Promise((resolve, reject) => {
    const sql = 'SELECT * FROM ingredients ORDER BY name';
    db.all(sql, [], (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
};

/**
 * Return all the rules of incompatibilities present in the DB
 */
exports.getAllIncompatibilities = () => {
  return new Promise((resolve, reject) => {
    const sql = 'SELECT * FROM incompatibilities';
    db.all(sql, [], (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
};

/**
 * Return all the rules of requirements present in the DB
 */
exports.getAllRequirements = () => {
  return new Promise((resolve, reject) => {
    const sql = 'SELECT * FROM requirements';
    db.all(sql, [], (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
};

/**
 * Decremenent the availability of the ingredients if it is limited
 */
exports.decrementAvailability = (ingredientId) => {
  return new Promise((resolve, reject) => {
    const sql = `
      UPDATE ingredients 
      SET availability = availability - 1 
      WHERE id = ? AND availability IS NOT NULL AND availability > 0
    `;
    db.run(sql, [ingredientId], function (err) {
      if (err) reject(err);
      else resolve(this.changes); // restituisce 1 se modificato, 0 se no
    });
  });
};

/**
 * Increment the availability of the ingredients if it is limited
 */
exports.incrementAvailability = (ingredientId) => {
  return new Promise((resolve, reject) => {
    const sql = `
      UPDATE ingredients 
      SET availability = availability + 1 
      WHERE id = ? AND availability IS NOT NULL
    `;
    db.run(sql, [ingredientId], function (err) {
      if (err) reject(err);
      else resolve(this.changes);
    });
  });
};
