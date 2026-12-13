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

// READ all orders
router.get("/", (req, res) => {
  try {
    const db = readDb();
    res.json(db.orders || []);
  } catch (err) {
    res.status(500).json({ message: "Failed to read orders", error: err.message });
  }
});

// CREATE order
router.post("/", (req, res) => {
  try {
    const { customerName, phone, address, items, subtotal, deliveryFee, total } =
      req.body;

    if (
      !customerName ||
      !phone ||
      !address ||
      !Array.isArray(items) ||
      items.length === 0
    ) {
      return res.status(400).json({ message: "Invalid order details" });
    }

    const db = readDb();
    if (!Array.isArray(db.orders)) {
      db.orders = [];
    }

    const newOrder = {
      id: `ORD-${Date.now().toString().slice(-6)}`,
      customerName: String(customerName).trim(),
      phone: String(phone).trim(),
      address: String(address).trim(),
      items,
      subtotal: Number(subtotal) || 0,
      deliveryFee: Number(deliveryFee) || 0,
      total: Number(total) || 0,
      createdAt: new Date().toISOString(),
    };

    db.orders.unshift(newOrder);
    writeDb(db);
    res.status(201).json(newOrder);
  } catch (err) {
    res.status(500).json({ message: "Failed to save order", error: err.message });
  }
});

module.exports = router;