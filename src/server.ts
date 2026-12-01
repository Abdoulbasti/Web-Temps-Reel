import express, { NextFunction, Request, Response } from "express";
import { db, initDb } from "./db";
import ordersRouter, { scheduleDelivery } from "./routes/orders";
import productsRouter from "./routes/products";
import usersRouter from "./routes/users";
import { Order } from "./types";

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static("public"));

app.get("/events", (req, res) => {
});

app.use("/users", usersRouter);
app.use("/products", productsRouter);
app.use("/orders", ordersRouter);

app.use((err: Error & { type?: string }, req: Request, res: Response, next: NextFunction) => {
  if (err.type === "entity.parse.failed") {
    res.status(400).json({ error: "JSON invalide" });
    return;
  }
  console.error(err);
  res.status(500).json({ error: "Erreur interne du serveur" });
});

async function start(): Promise<void> {
  await initDb();

  const orders: Order[] = await db.getData("/orders");
  for (const o of orders) {
    if (o.status === "shipped") {
      scheduleDelivery(o.id);
    }
  }

  app.listen(PORT, () => {
    console.log(`Serveur lancé sur http://localhost:${PORT}`);
  });
}

start();
