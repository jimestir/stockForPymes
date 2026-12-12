import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';

const mocks = vi.hoisted(() => ({
  prisma: {
    product: {
      findMany: vi.fn()
    }
  }
}));

vi.mock('../src/lib/prisma.js', () => ({ prisma: mocks.prisma }));

const rows = [
  {
    id: '33333333-3333-4333-8333-333333333333',
    name: 'Paracetamol 500 mg',
    description: 'Analgésico',
    ean: '8412345678901',
    requiresPrescription: false,
    categoryId: '44444444-4444-4444-8444-444444444444',
    category: { id: '44444444-4444-4444-8444-444444444444', name: 'Analgésicos' }
  }
];

function createTestApp() {
  return createApp({ searchRepository: { search: vi.fn(async () => []) } });
}

beforeEach(() => {
  mocks.prisma.product.findMany.mockReset();
  mocks.prisma.product.findMany.mockResolvedValue(rows);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('GET /api/products', () => {
  it('returns products including their category name', async () => {
    const response = await request(createTestApp())
      .get('/api/products')
      .query({ q: 'para', categoryId: '44444444-4444-4444-8444-444444444444' });

    expect(response.status).toBe(200);
    expect(response.body).toEqual(rows);
    expect(mocks.prisma.product.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        select: expect.objectContaining({
          category: { select: { id: true, name: true } }
        })
      })
    );
  });

  it('rejects an invalid categoryId without querying the database', async () => {
    const response = await request(createTestApp())
      .get('/api/products')
      .query({ categoryId: 'not-a-uuid' });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'categoryId must be a valid UUID' });
    expect(mocks.prisma.product.findMany).not.toHaveBeenCalled();
  });
});
