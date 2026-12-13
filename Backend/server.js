const express = require("express");
const cors = require("cors");

const vegetablesRouter = require("./Routes/vegetables");
const ordersRouter = require("./Routes/orders");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ message: "Fresh&Veg API is running" });
});

app.use("/api/vegetables", vegetablesRouter);
app.use("/api/orders", ordersRouter);

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Fresh&Veg backend listening on http://0.0.0.0:${PORT}`);
});