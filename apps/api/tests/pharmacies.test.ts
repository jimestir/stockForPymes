import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { signAccessToken } from '../src/lib/jwt.js';

const mocks = vi.hoisted(() => ({
  prisma: {
    pharmacy: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn()
    },
    user: { create: vi.fn() }
  }
}));

vi.mock('../src/lib/prisma.js', () => ({ prisma: mocks.prisma }));

const adminToken = signAccessToken({
  sub: '11111111-1111-4111-8111-111111111111',
  email: 'admin@stockpymes.local',
  role: 'ADMIN',
  pharmacyId: null
});

const pharmacyRow = {
  id: '22222222-2222-4222-8222-222222222222',
  name: 'Farmacia Central',
  address: 'Calle Mayor 1',
  cp: '28001',
  lat: 40.4168,
  lng: -3.7038,
  phone: '910000001',
  description: 'Farmacia de demostración',
  imageUrl: 'https://example.com/pharmacy.jpg',
  status: 'APPROVED',
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-01T00:00:00.000Z')
};

function createTestApp() {
  return createApp({
    searchRepository: { search: vi.fn(async () => []) },
    eventHub: {
      subscribe: vi.fn(() => vi.fn()),
      publish: vi.fn(),
      subscriberCount: vi.fn(() => 0)
    } as unknown as import('../src/events/hub.js').EventHub
  });
}

beforeEach(() => {
  mocks.prisma.pharmacy.findMany.mockReset();
  mocks.prisma.pharmacy.findUnique.mockReset();
  mocks.prisma.pharmacy.create.mockReset();
  mocks.prisma.pharmacy.update.mockReset();
  mocks.prisma.user.create.mockReset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('GET /api/pharmacies', () => {
  it('returns a list of pharmacies', async () => {
    mocks.prisma.pharmacy.findMany.mockResolvedValue([pharmacyRow]);

    const response = await request(createTestApp()).get('/api/pharmacies');

    expect(response.status).toBe(200);
    expect(response.body).toEqual([
      {
        ...pharmacyRow,
        createdAt: pharmacyRow.createdAt.toISOString(),
        updatedAt: pharmacyRow.updatedAt.toISOString()
      }
    ]);
  });

  it('filters pharmacies by status', async () => {
    mocks.prisma.pharmacy.findMany.mockResolvedValue([]);

    const response = await request(createTestApp())
      .get('/api/pharmacies')
      .query({ status: 'PENDING' });

    expect(response.status).toBe(200);
    expect(mocks.prisma.pharmacy.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { status: 'PENDING' } })
    );
  });

  it('filters pharmacies by postal code', async () => {
    mocks.prisma.pharmacy.findMany.mockResolvedValue([]);

    const response = await request(createTestApp())
      .get('/api/pharmacies')
      .query({ cp: '28001' });

    expect(response.status).toBe(200);
    expect(mocks.prisma.pharmacy.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { cp: '28001' } })
    );
  });

  it('combines status and postal code filters', async () => {
    mocks.prisma.pharmacy.findMany.mockResolvedValue([]);

    const response = await request(createTestApp())
      .get('/api/pharmacies')
      .query({ status: 'APPROVED', cp: '28005' });

    expect(response.status).toBe(200);
    expect(mocks.prisma.pharmacy.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { status: 'APPROVED', cp: '28005' } })
    );
  });

  it('returns 400 for an invalid status', async () => {
    mocks.prisma.pharmacy.findMany.mockResolvedValue([]);

    const response = await request(createTestApp())
      .get('/api/pharmacies')
      .query({ status: 'INVALID' });

    expect(response.status).toBe(400);
  });
});

describe('GET /api/pharmacies/:id', () => {
  it('returns a pharmacy by id', async () => {
    mocks.prisma.pharmacy.findUnique.mockResolvedValue(pharmacyRow);

    const response = await request(createTestApp()).get(
      `/api/pharmacies/${pharmacyRow.id}`
    );

    expect(response.status).toBe(200);
    expect(response.body.id).toBe(pharmacyRow.id);
  });

  it('returns 404 when pharmacy does not exist', async () => {
    mocks.prisma.pharmacy.findUnique.mockResolvedValue(null);

    const response = await request(createTestApp()).get(
      '/api/pharmacies/33333333-3333-4333-8333-333333333333'
    );

    expect(response.status).toBe(404);
  });

  it('returns 400 for an invalid uuid', async () => {
    const response = await request(createTestApp()).get('/api/pharmacies/not-a-uuid');

    expect(response.status).toBe(400);
  });
});

describe('POST /api/pharmacies', () => {
  it('creates a pharmacy as admin', async () => {
    mocks.prisma.pharmacy.create.mockResolvedValue(pharmacyRow);

    const response = await request(createTestApp())
      .post('/api/pharmacies')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Farmacia Central',
        address: 'Calle Mayor 1',
        cp: '28001'
      });

    expect(response.status).toBe(201);
    expect(response.body.id).toBe(pharmacyRow.id);
  });

  it('rejects non-admin users', async () => {
    const clientToken = signAccessToken({
      sub: '44444444-4444-4444-8444-444444444444',
      email: 'client@example.com',
      role: 'CLIENT',
      pharmacyId: null
    });

    const response = await request(createTestApp())
      .post('/api/pharmacies')
      .set('Authorization', `Bearer ${clientToken}`)
      .send({
        name: 'Farmacia Central',
        address: 'Calle Mayor 1',
        cp: '28001'
      });

    expect(response.status).toBe(403);
  });
});

describe('PATCH /api/pharmacies/:id', () => {
  it('updates pharmacy status as admin', async () => {
    mocks.prisma.pharmacy.update.mockResolvedValue({
      ...pharmacyRow,
      status: 'REJECTED'
    });

    const response = await request(createTestApp())
      .patch(`/api/pharmacies/${pharmacyRow.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'REJECTED' });

    expect(response.status).toBe(200);
    expect(response.body.status).toBe('REJECTED');
  });

  it('returns 404 when pharmacy does not exist', async () => {
    mocks.prisma.pharmacy.update.mockRejectedValue(
      Object.assign(new Error('Record not found'), { code: 'P2025' })
    );

    const response = await request(createTestApp())
      .patch('/api/pharmacies/33333333-3333-4333-8333-333333333333')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'APPROVED' });

    expect(response.status).toBe(404);
  });
});

describe('POST /api/pharmacies/:id/users', () => {
  const newUser = {
    email: 'Ana.Martin@FarmaciaCentral.es',
    password: 'Farmacia2026',
    name: 'Ana Martín'
  };

  it('creates a pharmacy account linked to the pharmacy as admin', async () => {
    mocks.prisma.pharmacy.findUnique.mockResolvedValue({ id: pharmacyRow.id });
    mocks.prisma.user.create.mockResolvedValue({
      id: '33333333-3333-4333-8333-333333333333',
      email: 'ana.martin@farmaciacentral.es',
      name: 'Ana Martín',
      role: 'PHARMACY',
      pharmacyId: pharmacyRow.id
    });

    const response = await request(createTestApp())
      .post(`/api/pharmacies/${pharmacyRow.id}/users`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send(newUser);

    expect(response.status).toBe(201);
    expect(response.body.user).toMatchObject({ role: 'PHARMACY', pharmacyId: pharmacyRow.id });
    const data = mocks.prisma.user.create.mock.calls[0][0].data;
    expect(data).toMatchObject({
      email: 'ana.martin@farmaciacentral.es',
      role: 'PHARMACY',
      pharmacyId: pharmacyRow.id
    });
    expect(data.passwordHash).not.toBe(newUser.password);
  });

  it('rejects non-admin users', async () => {
    const pharmacyToken = signAccessToken({
      sub: '44444444-4444-4444-8444-444444444444',
      email: 'farmacia@example.com',
      role: 'PHARMACY',
      pharmacyId: pharmacyRow.id
    });

    const response = await request(createTestApp())
      .post(`/api/pharmacies/${pharmacyRow.id}/users`)
      .set('Authorization', `Bearer ${pharmacyToken}`)
      .send(newUser);

    expect(response.status).toBe(403);
    expect(mocks.prisma.user.create).not.toHaveBeenCalled();
  });

  it('returns 404 when the pharmacy does not exist', async () => {
    mocks.prisma.pharmacy.findUnique.mockResolvedValue(null);

    const response = await request(createTestApp())
      .post(`/api/pharmacies/${pharmacyRow.id}/users`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send(newUser);

    expect(response.status).toBe(404);
    expect(mocks.prisma.user.create).not.toHaveBeenCalled();
  });

  it('returns 409 when the email is already registered', async () => {
    mocks.prisma.pharmacy.findUnique.mockResolvedValue({ id: pharmacyRow.id });
    mocks.prisma.user.create.mockRejectedValue(
      Object.assign(new Error('Unique constraint failed'), { code: 'P2002' })
    );

    const response = await request(createTestApp())
      .post(`/api/pharmacies/${pharmacyRow.id}/users`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send(newUser);

    expect(response.status).toBe(409);
  });
});
