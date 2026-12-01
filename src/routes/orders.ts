import { Router } from "express";
import { db } from "../db";
import { Order, Product, Status, User } from "../types";

const router = Router();

const nextStatus: Partial<Record<Status, Status>> = { preparing: "shipped", shipped: "delivered" };
const statuses: Status[] = ["preparing", "shipped", "delivered", "cancelled"];

type OrderBody = { userId?: unknown; productId?: unknown; quantity?: unknown };

export function scheduleDelivery(id: number): void {
  setTimeout(async () => {
    try {
      const orders: Order[] = await db.getData("/orders");
      const order = orders.find((o) => o.id === id);
      if (order && order.status === "shipped") {
        order.status = "delivered";
        await db.push("/orders", orders);
      }
    } catch (err) {
      console.error(err);
    }
  }, 20000);
}

router.get("/", async (req, res) => {
  const orders: Order[] = await db.getData("/orders");
  res.json(orders);
});

router.get("/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    res.status(400).json({ error: "id invalide" });
    return;
  }

  const orders: Order[] = await db.getData("/orders");
  const order = orders.find((o) => o.id === id);
  if (!order) {
    res.status(404).json({ error: "Commande introuvable" });
    return;
  }

  res.json(order);
});

router.post("/", async (req, res) => {
  const body: OrderBody = req.body ?? {};
  const { userId, productId, quantity } = body;

  if (typeof userId !== "number" || !Number.isInteger(userId)) {
    res.status(400).json({ error: "userId manquant ou invalide" });
    return;
  }
  if (typeof productId !== "number" || !Number.isInteger(productId)) {
    res.status(400).json({ error: "productId manquant ou invalide" });
    return;
  }
  if (typeof quantity !== "number" || !Number.isInteger(quantity) || quantity < 1) {
    res.status(400).json({ error: "quantity manquante ou invalide" });
    return;
  }

  const users: User[] = await db.getData("/users");
  const products: Product[] = await db.getData("/products");
  const orders: Order[] = await db.getData("/orders");

  const user = users.find((u) => u.id === userId);
  if (!user) {
    res.status(404).json({ error: "Utilisateur introuvable" });
    return;
  }

  const product = products.find((p) => p.id === productId);
  if (!product) {
    res.status(404).json({ error: "Produit introuvable" });
    return;
  }

  if (quantity > product.stock) {
    res.status(409).json({ error: "Stock insuffisant" });
    return;
  }

  product.stock -= quantity;
  await db.push("/products", products);

  let maxId = 0;
  for (const o of orders) {
    if (o.id > maxId) {
      maxId = o.id;
    }
  }

  const order: Order = {
    id: maxId + 1,
    userId,
    productId,
    quantity,
    status: "preparing",
    createdAt: new Date().toISOString(),
  };

  orders.push(order);
  await db.push("/orders", orders);

  res.status(201).json(order);
});

router.patch("/:id/status", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    res.status(400).json({ error: "id invalide" });
    return;
  }

  const body: { status?: unknown } = req.body ?? {};
  const status = statuses.find((s) => s === body.status);
  if (!status) {
    res.status(400).json({ error: "status manquant ou invalide" });
    return;
  }

  const orders: Order[] = await db.getData("/orders");
  const order = orders.find((o) => o.id === id);
  if (!order) {
    res.status(404).json({ error: "Commande introuvable" });
    return;
  }

  if (status !== nextStatus[order.status]) {
    res.status(409).json({ error: `Passage de ${order.status} à ${status} interdit` });
    return;
  }

  order.status = status;
  await db.push("/orders", orders);

  if (status === "shipped") {
    scheduleDelivery(order.id);
  }

  res.json(order);
});

router.post("/:id/cancel", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    res.status(400).json({ error: "id invalide" });
    return;
  }

  const orders: Order[] = await db.getData("/orders");
  const order = orders.find((o) => o.id === id);
  if (!order) {
    res.status(404).json({ error: "Commande introuvable" });
    return;
  }

  if (order.status !== "preparing") {
    res.status(409).json({ error: "Seule une commande en préparation peut être annulée" });
    return;
  }

  const products: Product[] = await db.getData("/products");
  const product = products.find((p) => p.id === order.productId);
  if (product) {
    product.stock += order.quantity;
    await db.push("/products", products);
  }

  order.status = "cancelled";
  await db.push("/orders", orders);

  res.json(order);
});

export default router;
