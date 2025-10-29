BEGIN TRANSACTION;

-- Users Table
CREATE TABLE IF NOT EXISTS "users" (
	"id"	INTEGER NOT NULL UNIQUE,
	"email"	TEXT NOT NULL UNIQUE,
	"name"	TEXT,
	"salt"	TEXT NOT NULL,
	"password"	TEXT NOT NULL,
	"secret"	TEXT,
	PRIMARY KEY("id" AUTOINCREMENT)
);

-- Ingredients Table
CREATE TABLE IF NOT EXISTS "ingredients" (
	"id"	INTEGER NOT NULL UNIQUE,
	"name"	TEXT NOT NULL UNIQUE,
	"price"	REAL NOT NULL,
	"availability"	INTEGER, -- NULL for illimit avaiability
	PRIMARY KEY("id" AUTOINCREMENT)
);

-- Orders Tables
CREATE TABLE IF NOT EXISTS "orders" (
	"id"	INTEGER NOT NULL UNIQUE,
	"user_id"	INTEGER NOT NULL,
	"base_dish"	TEXT NOT NULL,
	"size"	TEXT NOT NULL,
	"total_price"	REAL NOT NULL,
	"date"	TEXT NOT NULL,
	PRIMARY KEY("id" AUTOINCREMENT),
	FOREIGN KEY("user_id") REFERENCES "users"("id")
);

-- Tabel for orders ingredients (molti-a-molti)
CREATE TABLE IF NOT EXISTS "order_ingredients" (
	"order_id"	INTEGER NOT NULL,
	"ingredient_id"	INTEGER NOT NULL,
	PRIMARY KEY("order_id", "ingredient_id"),
	FOREIGN KEY("order_id") REFERENCES "orders"("id"), -- potrei aggiungere ON DELETE CASCADE, da capire poi il dao --
	FOREIGN KEY("ingredient_id") REFERENCES "ingredients"("id")
);

-- Tabella for incompatibilities
CREATE TABLE IF NOT EXISTS "incompatibilities" (
	"ingredient1_id"	INTEGER NOT NULL,
	"ingredient2_id"	INTEGER NOT NULL,
	PRIMARY KEY("ingredient1_id", "ingredient2_id"),
	FOREIGN KEY("ingredient1_id") REFERENCES "ingredients"("id"),
	FOREIGN KEY("ingredient2_id") REFERENCES "ingredients"("id")
);

-- Tabella for requirements
CREATE TABLE IF NOT EXISTS "requirements" (
	"requiring_id"	INTEGER NOT NULL, -- Ingrediente che ha il requisito
	"required_id"	INTEGER NOT NULL,  -- Ingrediente che è richiesto
	PRIMARY KEY("requiring_id", "required_id"),
	FOREIGN KEY("requiring_id") REFERENCES "ingredients"("id"),
	FOREIGN KEY("required_id") REFERENCES "ingredients"("id")
);




-- User 1 : password_user1
INSERT INTO "users" VALUES (1, 'mario.rossi@test.com', 'Mario Rossi', '9de2bac6d8dc4585385e612ff9eded64', 'cbe3af9e958210fb68c438beb63aeb9cd2c0193ea209214c3d3906ce7b18a044', 'LXBSMDTMSP2I5XFXIYRGFVWSFI');
-- Admin 1 : password_admin1
INSERT INTO "users" VALUES (2, 'luigi.verdi@test.com', 'Luigi Verdi', '9744f4874fa297dd6dc92ae0010b4973', '0c1d279c6d9b614846873bff1f8eb06b5dd24946a9207da1a79e3a0a2e86d052', 'LXBSMDTMSP2I5XFXIYRGFVWSFI');
-- User 2 : password_user2
INSERT INTO "users" VALUES (3, 'anna.bianchi@test.com', 'Anna Bianchi', 'b1af3e3b9ac6497ea7ec07d973050606', 'ea219114f379e1ed76699157832212c09f764ef77cbb256fcd0d106c1f153169', 'LXBSMDTMSP2I5XFXIYRGFVWSFI');
-- Admin 3 : password_admin2
INSERT INTO "users" VALUES (4, 'carla.neri@test.com', 'Carla Neri', '934eefbcb64716d77f2ca417c4b8cfad', 'a831d025d0d389edac4be5625f154861694cc265f94506e6e615a9352766ba0d', 'LXBSMDTMSP2I5XFXIYRGFVWSFI');

--  insert of ingredients 
INSERT INTO "ingredients" VALUES (1, 'mozzarella', 1.00, 3);
INSERT INTO "ingredients" VALUES (2, 'tomatoes', 0.50, NULL);
INSERT INTO "ingredients" VALUES (3, 'mushrooms', 0.80, 3);
INSERT INTO "ingredients" VALUES (4, 'ham', 1.20, 2);
INSERT INTO "ingredients" VALUES (5, 'olives', 0.70, NULL);
INSERT INTO "ingredients" VALUES (6, 'tuna', 1.50, 2);
INSERT INTO "ingredients" VALUES (7, 'eggs', 1.00, NULL);
INSERT INTO "ingredients" VALUES (8, 'anchovies', 1.50, 1);
INSERT INTO "ingredients" VALUES (9, 'parmesan', 1.20, NULL);
INSERT INTO "ingredients" VALUES (10, 'carrots', 0.40, NULL);
INSERT INTO "ingredients" VALUES (11, 'potatoes', 0.30, NULL);

-- Incompatibilities
-- eggs (7) incompatibile con mushrooms (3) e tomatoes (2)
INSERT INTO "incompatibilities" VALUES (7, 3);
INSERT INTO "incompatibilities" VALUES (7, 2);
-- ham (4) incompatibile con mushrooms (3)
INSERT INTO "incompatibilities" VALUES (4, 3);
-- olives (5) incompatibile con anchovies (8)
INSERT INTO "incompatibilities" VALUES (5, 8);

-- Requirements
-- tomatoes (2) richiede olives (5)
INSERT INTO "requirements" VALUES (2, 5);
-- parmesan (9) richiede mozzarella (1)
INSERT INTO "requirements" VALUES (9, 1);
-- mozzarella (1) richiede tomatoes (2)
INSERT INTO "requirements" VALUES (1, 2);
-- tuna (6) richiede olives (5)
INSERT INTO "requirements" VALUES (6, 5);


-- User 3 (Anna Bianchi) - 2 ordini Small
INSERT INTO "orders" VALUES (1, 3, 'Salad', 'Small', 5.70, '2025-06-20T10:30:00');
INSERT INTO "order_ingredients" VALUES (1, 10); -- carrots
INSERT INTO "order_ingredients" VALUES (1, 11); -- potatoes

INSERT INTO "orders" VALUES (2, 3, 'Pasta', 'Small', 6.20, '2025-06-21T12:00:00');
INSERT INTO "order_ingredients" VALUES (2, 2);  -- tomatoes
INSERT INTO "order_ingredients" VALUES (2, 5);  -- olives

-- User 2 (Luigi Verdi) - 1 Medium e 1 Large
INSERT INTO "orders" VALUES (3, 2, 'Pizza', 'Medium', 10.40, '2025-06-22T19:45:00');
INSERT INTO "order_ingredients" VALUES (3, 1); -- mozzarella (1 consumata)
INSERT INTO "order_ingredients" VALUES (3, 2); -- tomatoes
INSERT INTO "order_ingredients" VALUES (3, 5); -- olives
INSERT INTO "order_ingredients" VALUES (3, 4); -- ham (1 consumato)

INSERT INTO "orders" VALUES (4, 2, 'Pasta', 'Large', 15.60, '2025-06-23T20:15:00');
INSERT INTO "order_ingredients" VALUES (4, 6);  -- tuna (1 consumato)
INSERT INTO "order_ingredients" VALUES (4, 5);  -- olives
INSERT INTO "order_ingredients" VALUES (4, 9);  -- parmesan
INSERT INTO "order_ingredients" VALUES (4, 1);  -- mozzarella (1 consumata)
INSERT INTO "order_ingredients" VALUES (4, 2);  -- tomatoes
INSERT INTO "order_ingredients" VALUES (4, 10); -- carrots
INSERT INTO "order_ingredients" VALUES (4, 11); -- potatoes



COMMIT;