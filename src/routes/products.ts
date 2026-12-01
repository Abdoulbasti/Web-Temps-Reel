import { Router } from "express";
import { db } from "../db";
import { Product } from "../types";

const router = Router();

router.get("/", async (req, res) => {
  const products: Product[] = await db.getData("/products");
  res.json(products);
});

export default router;
