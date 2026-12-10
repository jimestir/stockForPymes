import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';

const mocks = vi.hoisted(() => ({
  prisma: {
    user: { create: vi.fn() },
    pharmacy: { findUnique: vi.fn() }
  }
}));

vi.mock('../src/lib/prisma.js', () => ({ prisma: mocks.prisma }));

const pharmacyId = '22222222-2222-4222-8222-222222222222';

function createTestApp() {
  return createApp({
    searchRepository: { search: vi.fn(async () => []) }
  });
}

beforeEach(() => {
  mocks.prisma.user.create.mockReset();
  mocks.prisma.pharmacy.findUnique.mockReset();
});

describe('POST /api/auth/register', () => {
  it('registers a client and returns a token', async () => {
    mocks.prisma.user.create.mockResolvedValue({
      id: '11111111-1111-4111-8111-111111111111',
      email: 'lucia.garcia@correo.es',
      name: 'Lucía García',
      role: 'CLIENT',
      pharmacyId: null
    });

    const response = await request(createTestApp())
      .post('/api/auth/register')
      .send({
        email: 'Lucia.Garcia@correo.es',
        password: 'Farmacia2026',
        name: 'Lucía García',
        role: 'CLIENT'
      });

    expect(response.status).toBe(201);
    expect(response.body.token).toEqual(expect.any(String));
    expect(response.body.user).toMatchObject({ role: 'CLIENT', pharmacyId: null });
    expect(mocks.prisma.user.create.mock.calls[0][0].data).toMatchObject({
      email: 'lucia.garcia@correo.es',
      role: 'CLIENT',
      pharmacyId: null
    });
  });

  it('defaults to the CLIENT role when no role is sent', async () => {
    mocks.prisma.user.create.mockResolvedValue({
      id: '11111111-1111-4111-8111-111111111111',
      email: 'marta.diaz@correo.es',
      name: 'Marta Díaz',
      role: 'CLIENT',
      pharmacyId: null
    });

    const response = await request(createTestApp())
      .post('/api/auth/register')
      .send({ email: 'marta.diaz@correo.es', password: 'Farmacia2026', name: 'Marta Díaz' });

    expect(response.status).toBe(201);
    expect(mocks.prisma.user.create.mock.calls[0][0].data.role).toBe('CLIENT');
  });

  it('refuses to create a pharmacy account through public registration', async () => {
    const response = await request(createTestApp())
      .post('/api/auth/register')
      .send({
        email: 'intruso@correo.es',
        password: 'Farmacia2026',
        name: 'Intruso',
        role: 'PHARMACY',
        pharmacyId
      });

    expect(response.status).toBe(403);
    expect(response.body).toEqual({
      error: 'Pharmacy accounts are created by an administrator'
    });
    expect(mocks.prisma.user.create).not.toHaveBeenCalled();
  });

  it('rejects a client registration that carries a pharmacyId', async () => {
    const response = await request(createTestApp())
      .post('/api/auth/register')
      .send({
        email: 'cliente@correo.es',
        password: 'Farmacia2026',
        name: 'Cliente',
        role: 'CLIENT',
        pharmacyId
      });

    expect(response.status).toBe(400);
    expect(mocks.prisma.user.create).not.toHaveBeenCalled();
  });
});
