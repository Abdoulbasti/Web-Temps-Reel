import { Router } from "express";
import { db } from "../db";
import { User } from "../types";

const router = Router();

router.get("/", async (req, res) => {
  const users: User[] = await db.getData("/users");
  res.json(users);
});

export default router;
