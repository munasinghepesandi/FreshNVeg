const express = require("express");
const fs = require("fs");
const path = require("path");

const router = express.Router();
const dbPath = path.join(__dirname, "../Data/store.json");

function readDb() {
  return JSON.parse(fs.readFileSync(dbPath, "utf-8"));
}

function writeDb(data) {
  fs.writeFileSync(dbPath, JSON.stringify(data, null, 2), "utf-8");
}

// READ all vegetables
router.get("/", (req, res) => {
  const db = readDb();
  res.json(db.vegetables);
});

// READ single vegetable
router.get("/:id", (req, res) => {
  const db = readDb();
  const item = db.vegetables.find((v) => v.id === req.params.id);
  if (!item) {
    return res.status(404).json({ message: "Vegetable not found" });
  }
  res.json(item);
});

// CREATE vegetable
router.post("/", (req, res) => {
  const { name, category, price, unit, stock, image, description } = req.body;
  if (!name || price === undefined) {
    return res.status(400).json({ message: "Name and price are required" });
  }

  const db = readDb();
  const newVeg = {
    id: `veg-${Date.now()}`,
    name: String(name).trim(),
    category: category ? String(category).trim() : "General",
    price: Number(price),
    unit: unit ? String(unit).trim() : "1kg",
    stock: stock !== undefined ? Number(stock) : 10,
    image:
      image ||
      "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=600&q=80",
    description: description || "Fresh quality vegetable supplied by Fresh&Veg.",
  };

  db.vegetables.unshift(newVeg);
  writeDb(db);
  res.status(201).json(newVeg);
});

// UPDATE vegetable
router.put("/:id", (req, res) => {
  const db = readDb();
  const index = db.vegetables.findIndex((v) => v.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ message: "Vegetable not found" });
  }

  const current = db.vegetables[index];
  const updated = {
    ...current,
    ...req.body,
    id: current.id,
    price:
      req.body.price !== undefined ? Number(req.body.price) : current.price,
    stock:
      req.body.stock !== undefined ? Number(req.body.stock) : current.stock,
  };

  db.vegetables[index] = updated;
  writeDb(db);
  res.json(updated);
});

// DELETE vegetable
router.delete("/:id", (req, res) => {
  const db = readDb();
  const exists = db.vegetables.some((v) => v.id === req.params.id);
  if (!exists) {
    return res.status(404).json({ message: "Vegetable not found" });
  }

  db.vegetables = db.vegetables.filter((v) => v.id !== req.params.id);
  writeDb(db);
  res.json({ message: "Vegetable deleted", id: req.params.id });
});

module.exports = router;
