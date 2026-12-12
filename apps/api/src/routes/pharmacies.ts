import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { hashPassword } from "../lib/password.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import {
  pharmacyCreateSchema,
  pharmacyStatusSchema,
  pharmacyUpdateSchema,
  pharmacyUserCreateSchema,
  type PharmacyCreateInput,
  type PharmacyUpdateInput,
  type PharmacyUserCreateInput,
} from "../schemas/pharmacy.js";

export const pharmaciesRouter = Router();

const uuidSchema = z.uuid();

const pharmacySelect = {
  id: true,
  name: true,
  address: true,
  cp: true,
  lat: true,
  lng: true,
  phone: true,
  description: true,
  imageUrl: true,
  status: true,
  createdAt: true,
  updatedAt: true,
} as const;

pharmaciesRouter.get("/", async (req, res) => {
  try {
    const status =
      typeof req.query.status === "string" ? req.query.status.trim() : undefined;
    const cp = typeof req.query.cp === "string" ? req.query.cp.trim() : undefined;

    if (status && !pharmacyStatusSchema.safeParse(status).success) {
      res.status(400).json({ error: "status must be PENDING, APPROVED or REJECTED" });
      return;
    }

    const pharmacies = await prisma.pharmacy.findMany({
      where: {
        ...(status ? { status: status as "PENDING" | "APPROVED" | "REJECTED" } : {}),
        ...(cp ? { cp } : {}),
      },
      select: pharmacySelect,
      orderBy: { name: "asc" },
    });

    res.json(pharmacies);
  } catch (error) {
    console.error("listPharmacies error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

pharmaciesRouter.get("/:id", async (req, res) => {
  try {
    const id = String(req.params.id);
    if (!uuidSchema.safeParse(id).success) {
      res.status(400).json({ error: "id must be a valid UUID" });
      return;
    }

    const pharmacy = await prisma.pharmacy.findUnique({
      where: { id },
      select: pharmacySelect,
    });

    if (!pharmacy) {
      res.status(404).json({ error: "Pharmacy not found" });
      return;
    }

    res.json(pharmacy);
  } catch (error) {
    console.error("getPharmacy error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

pharmaciesRouter.post(
  "/",
  requireAuth,
  requireRole("ADMIN"),
  validateBody(pharmacyCreateSchema),
  async (req, res) => {
    const data = req.body as PharmacyCreateInput;
    const pharmacy = await prisma.pharmacy.create({ data });
    res.status(201).json(pharmacy); // 201 = Created
  },
);

pharmaciesRouter.patch(
  "/:id",
  requireAuth,
  requireRole("ADMIN"),
  validateBody(pharmacyUpdateSchema),
  async (req, res) => {
    const id = String(req.params.id);
    const data = req.body as PharmacyUpdateInput;

    if (!uuidSchema.safeParse(id).success) {
      res.status(400).json({ error: "id must be a valid UUID" });
      return;
    }

    try {
      const pharmacy = await prisma.pharmacy.update({
        where: { id },
        data,
        select: pharmacySelect,
      });
      res.json(pharmacy);
    } catch (error) {
      if (
        error instanceof Error &&
        "code" in error &&
        error.code === "P2025"
      ) {
        res.status(404).json({ error: "Pharmacy not found" });
        return;
      }
      console.error("updatePharmacy error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  },
);

// Pharmacy staff accounts are created by an administrator once the pharmacy
// has been verified, so nobody can claim a pharmacy through public sign-up.
pharmaciesRouter.post(
  "/:id/users",
  requireAuth,
  requireRole("ADMIN"),
  validateBody(pharmacyUserCreateSchema),
  async (req, res) => {
    const id = String(req.params.id);
    const data = req.body as PharmacyUserCreateInput;

    if (!uuidSchema.safeParse(id).success) {
      res.status(400).json({ error: "id must be a valid UUID" });
      return;
    }

    try {
      const pharmacy = await prisma.pharmacy.findUnique({
        where: { id },
        select: { id: true },
      });
      if (!pharmacy) {
        res.status(404).json({ error: "Pharmacy not found" });
        return;
      }

      const user = await prisma.user.create({
        data: {
          email: data.email.toLowerCase().trim(),
          passwordHash: await hashPassword(data.password),
          name: data.name,
          phone: data.phone,
          role: "PHARMACY",
          pharmacyId: id,
        },
        select: { id: true, email: true, name: true, role: true, pharmacyId: true },
      });

      res.status(201).json({ user });
    } catch (error) {
      if (
        error instanceof Error &&
        "code" in error &&
        error.code === "P2002"
      ) {
        res.status(409).json({ error: "Email already registered" });
        return;
      }
      console.error("createPharmacyUser error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  },
);
