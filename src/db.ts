import { JsonDB, Config } from "node-json-db";
import { Order, Product, User } from "./types";

export const db = new JsonDB(new Config("data/db", true, true, "/"));

export async function initDb(): Promise<void> {
  if (await db.exists("/users")) {
    return;
  }

  const users: User[] = [
    { id: 1, name: "Alice Martin", username: "alice", email: "alice@example.com" },
    { id: 2, name: "Bob Durand", username: "bob", email: "bob@example.com" },
  ];

  const products: Product[] = [
    { id: 1, name: "Clavier mécanique", stock: 10 },
    { id: 2, name: "Souris sans fil", stock: 25 },
    { id: 3, name: "Écran 27 pouces", stock: 5 },
  ];

  const orders: Order[] = [];

  await db.push("/users", users);
  await db.push("/products", products);
  await db.push("/orders", orders);
}
