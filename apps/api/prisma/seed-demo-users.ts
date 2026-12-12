import { PrismaClient, UserRole } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { config } from 'dotenv';
import { resolve } from 'node:path';

config({ path: resolve(import.meta.dirname, '../../../.env') });

const prisma = new PrismaClient();

// Script solo para desarrollo: crea cuentas con contraseñas conocidas para
// probar la interfaz de los tres roles. No debe ejecutarse en producción.
const DEMO_PASSWORD = 'Demo1234!';

type DemoClient = {
  email: string;
  name: string;
  phone: string | null;
  password?: string;
};

const CLIENTS: DemoClient[] = [
  {
    email: 'cliente.demo@example.com',
    name: 'Cliente Demo',
    phone: '600000001',
    // Se mantiene la contraseña de docs/requests.http.
    password: 'secreto123'
  },
  {
    email: 'maria.garcia@demo.local',
    name: 'María García',
    phone: '600000002'
  },
  {
    email: 'juan.lopez@demo.local',
    name: 'Juan López',
    phone: null
  }
];

type DemoPharmacyUser = {
  email: string;
  name: string;
  phone: string;
  pharmacy: string;
};

const PHARMACY_USERS: DemoPharmacyUser[] = [
  {
    email: 'farmacia.central@demo.local',
    name: 'Farmacéutico Central',
    phone: '610000001',
    pharmacy: 'Farmacia Central'
  },
  {
    email: 'farmacia.latina@demo.local',
    name: 'Farmacéutico La Latina',
    phone: '610000002',
    pharmacy: 'Farmacia La Latina'
  },
  {
    email: 'farmacia.retiro@demo.local',
    name: 'Farmacéutico Retiro',
    phone: '610000003',
    pharmacy: 'Farmacia Retiro'
  },
  {
    email: 'farmacia.lavapies@demo.local',
    name: 'Farmacéutico Lavapiés',
    phone: '610000004',
    pharmacy: 'Farmacia Lavapiés'
  }
];

type UpsertUserInput = {
  email: string;
  name: string;
  phone: string | null;
  password: string;
  role: UserRole;
  pharmacyId: string | null;
};

async function upsertUser(input: UpsertUserInput) {
  const email = input.email.toLowerCase().trim();
  const passwordHash = await bcrypt.hash(input.password, 10);
  const data = {
    name: input.name,
    phone: input.phone,
    passwordHash,
    role: input.role,
    pharmacyId: input.pharmacyId
  };

  await prisma.user.upsert({
    where: { email },
    update: data,
    create: { email, ...data }
  });
}

async function main() {
  let clients = 0;
  for (const client of CLIENTS) {
    await upsertUser({
      email: client.email,
      name: client.name,
      phone: client.phone,
      password: client.password ?? DEMO_PASSWORD,
      role: UserRole.CLIENT,
      pharmacyId: null
    });
    clients += 1;
  }

  let pharmacyUsers = 0;
  for (const user of PHARMACY_USERS) {
    const pharmacy = await prisma.pharmacy.findFirst({
      where: { name: user.pharmacy }
    });
    if (!pharmacy) {
      console.warn(
        `Aviso: no existe "${user.pharmacy}". Ejecuta "npm run db:seed" antes; ` +
          `se omite la cuenta ${user.email}.`
      );
      continue;
    }

    await upsertUser({
      email: user.email,
      name: user.name,
      phone: user.phone,
      password: DEMO_PASSWORD,
      role: UserRole.PHARMACY,
      pharmacyId: pharmacy.id
    });
    pharmacyUsers += 1;
  }

  console.log(
    `Usuarios de demo listos: ${clients} clientes, ${pharmacyUsers} cuentas de farmacia.`
  );
  console.log(
    `Contraseña por defecto: ${DEMO_PASSWORD} (cliente.demo@example.com usa secreto123).`
  );
}

main()
  .catch((error) => {
    console.error('Error creando los usuarios de demo:', error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
