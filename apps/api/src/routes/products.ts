import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';

export const productsRouter = Router();

const productSelect = {
  id: true,
  name: true,
  description: true,
  ean: true,
  requiresPrescription: true,
  categoryId: true,
  // La web usa el nombre de la categoría para el filtro del comparador.
  category: { select: { id: true, name: true } }
} as const;

const uuidSchema = z.uuid();

// Endpoint GET(/) -> Lista y filtra los productos
productsRouter.get('/', async (req, res) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : undefined;
    const ean =
      typeof req.query.ean === 'string' ? req.query.ean.trim() : undefined;
    const categoryId =
      typeof req.query.categoryId === 'string'
        ? req.query.categoryId.trim()
        : undefined;

    if (categoryId && !uuidSchema.safeParse(categoryId).success) {
      res.status(400).json({ error: 'categoryId must be a valid UUID' });
      return;
    }

    const products = await prisma.product.findMany({
      where: {
        AND: [
          q ? { name: { contains: q, mode: 'insensitive' } } : {},
          ean ? { ean } : {},
          categoryId ? { categoryId } : {}
        ]
      },
      select: productSelect,
      orderBy: { name: 'asc' }
    });

    res.json(products);
  } catch (error) {
    console.error('listProducts error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});
