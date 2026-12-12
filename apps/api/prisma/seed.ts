import { PrismaClient } from '@prisma/client';
import { config } from 'dotenv';
import { resolve } from 'node:path';

config({ path: resolve(import.meta.dirname, '../../../.env') });

const prisma = new PrismaClient();

const CATEGORIES = ['Analgésicos', 'Antibióticos', 'Digestivo', 'Dermatología', 'Vitaminas'];

const PRODUCTS = [
  {
    name: 'Paracetamol 500 mg',
    description: 'Analgésico y antipirético',
    ean: '8412345678901',
    category: 'Analgésicos'
  },
  {
    name: 'Ibuprofeno 400 mg',
    description: 'Antiinflamatorio no esteroideo',
    ean: '8412345678918',
    category: 'Analgésicos'
  },
  {
    name: 'Amoxicilina 500 mg',
    description: 'Antibiótico de amplio espectro',
    ean: '8412345678925',
    category: 'Antibióticos',
    requiresPrescription: true
  },
  {
    name: 'Azitromicina 500 mg',
    description: 'Antibiótico macrólido',
    ean: '8412345678932',
    category: 'Antibióticos',
    requiresPrescription: true
  },
  {
    name: 'Omeprazol 20 mg',
    description: 'Inhibidor de la bomba de protones',
    ean: '8412345678949',
    category: 'Digestivo'
  },
  {
    name: 'Salbutamol 100 mcg',
    description: 'Broncodilatador en aerosol',
    ean: '8412345678956',
    category: 'Digestivo',
    requiresPrescription: true
  },
  {
    name: 'Hidrocortisona crema 1%',
    description: 'Corticoide tópico',
    ean: '8412345678963',
    category: 'Dermatología'
  },
  {
    name: 'Protector solar SPF 50',
    description: 'Fotoprotector de amplio espectro',
    ean: '8412345678970',
    category: 'Dermatología'
  },
  {
    name: 'Vitamina C 1000 mg',
    description: 'Complemento vitamínico en comprimidos',
    ean: '8412345678987',
    category: 'Vitaminas'
  },
  {
    name: 'Vitamina D 1000 UI',
    description: 'Complemento vitamínico en gotas',
    ean: '8412345678994',
    category: 'Vitaminas'
  }
];

type DemoPharmacy = {
  name: string;
  address: string;
  cp: string;
  lat: number;
  lng: number;
  phone: string;
  description: string;
  imageUrl: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
};

// Imágenes de demostración alojadas en Unsplash. El frontend muestra una
// imagen de respaldo si alguna no carga.
const PHARMACY_IMAGE_1 =
  'https://images.unsplash.com/photo-1585435557343-3b092031a831?w=800&h=500&fit=crop';
const PHARMACY_IMAGE_2 =
  'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=800&h=500&fit=crop';
const PHARMACY_IMAGE_3 =
  'https://images.unsplash.com/photo-1576602976047-174e57a47881?w=800&h=500&fit=crop';

// Las farmacias PENDING/REJECTED no aparecen en el comparador; se incluyen para
// poder probar los filtros y la moderación del panel de ADMIN.
const PHARMACIES: DemoPharmacy[] = [
  {
    name: 'Farmacia Central',
    address: 'Calle Mayor 1',
    cp: '28001',
    lat: 40.4168,
    lng: -3.7038,
    phone: '910000001',
    description:
      'Farmacia histórica en el centro de Madrid, con atención personalizada y un amplio catálogo de parafarmacia.',
    imageUrl: PHARMACY_IMAGE_1,
    status: 'APPROVED'
  },
  {
    name: 'Farmacia del Barrio',
    address: 'Avenida del Puerto 22',
    cp: '28002',
    lat: 40.425,
    lng: -3.69,
    phone: '910000002',
    description:
      'Tu farmacia de barrio en el distrito de Retiro, con consejo farmacéutico diario y servicio de proximidad.',
    imageUrl: PHARMACY_IMAGE_2,
    status: 'APPROVED'
  },
  {
    name: 'Farmacia La Latina',
    address: 'Calle de Toledo 45',
    cp: '28005',
    lat: 40.4118,
    lng: -3.7095,
    phone: '910000003',
    description:
      'Farmacia de proximidad en el casco histórico, especializada en dermocosmética y cuidado diario.',
    imageUrl: PHARMACY_IMAGE_3,
    status: 'APPROVED'
  },
  {
    name: 'Farmacia Salamanca',
    address: 'Calle de Serrano 80',
    cp: '28006',
    lat: 40.4313,
    lng: -3.687,
    phone: '910000004',
    description:
      'Farmacia en el barrio de Salamanca con formulación magistral y asesoramiento farmacéutico experto.',
    imageUrl: PHARMACY_IMAGE_1,
    status: 'APPROVED'
  },
  {
    name: 'Farmacia Moncloa',
    address: 'Calle de la Princesa 60',
    cp: '28008',
    lat: 40.4354,
    lng: -3.7188,
    phone: '910000005',
    description:
      'Farmacia universitaria junto al campus de Moncloa, con horario ampliado y atención al estudiante.',
    imageUrl: PHARMACY_IMAGE_2,
    status: 'REJECTED'
  },
  {
    name: 'Farmacia Chamberí',
    address: 'Calle de Fuencarral 120',
    cp: '28010',
    lat: 40.4329,
    lng: -3.7047,
    phone: '910000006',
    description:
      'Farmacia familiar en Chamberí, con seguimiento farmacoterapéutico y medición de parámetros de salud.',
    imageUrl: PHARMACY_IMAGE_3,
    status: 'APPROVED'
  },
  {
    name: 'Farmacia Lavapiés',
    address: 'Calle de Embajadores 33',
    cp: '28012',
    lat: 40.4093,
    lng: -3.7049,
    phone: '910000007',
    description:
      'Farmacia multicultural en Lavapiés, con atención en varios idiomas y una completa línea de parafarmacia.',
    imageUrl: PHARMACY_IMAGE_1,
    status: 'PENDING'
  },
  {
    name: 'Farmacia Retiro',
    address: 'Calle de Alcalá 200',
    cp: '28028',
    lat: 40.421,
    lng: -3.6786,
    phone: '910000008',
    description:
      'Farmacia junto al parque del Retiro, especializada en cuidado respiratorio y bienestar.',
    imageUrl: PHARMACY_IMAGE_2,
    status: 'APPROVED'
  }
];

type DemoInventory = {
  pharmacy: string;
  product: string;
  stock: number;
  price: number;
};

// Stock y precio de demo por farmacia. Re-ejecutar el seed restablece estos
// valores. Las filas con stock 0 permiten ver el badge "Sin stock".
const INVENTORY: DemoInventory[] = [
  { pharmacy: 'Farmacia Central', product: 'Paracetamol 500 mg', stock: 40, price: 4.95 },
  { pharmacy: 'Farmacia Central', product: 'Ibuprofeno 400 mg', stock: 25, price: 6.5 },
  { pharmacy: 'Farmacia Central', product: 'Amoxicilina 500 mg', stock: 12, price: 9.9 },
  { pharmacy: 'Farmacia Central', product: 'Omeprazol 20 mg', stock: 30, price: 7.25 },
  { pharmacy: 'Farmacia Central', product: 'Protector solar SPF 50', stock: 8, price: 15.9 },

  { pharmacy: 'Farmacia del Barrio', product: 'Paracetamol 500 mg', stock: 60, price: 4.75 },
  { pharmacy: 'Farmacia del Barrio', product: 'Ibuprofeno 400 mg', stock: 18, price: 6.95 },
  { pharmacy: 'Farmacia del Barrio', product: 'Azitromicina 500 mg', stock: 5, price: 12.4 },
  { pharmacy: 'Farmacia del Barrio', product: 'Salbutamol 100 mcg', stock: 14, price: 5.8 },
  { pharmacy: 'Farmacia del Barrio', product: 'Hidrocortisona crema 1%', stock: 22, price: 8.35 },

  { pharmacy: 'Farmacia La Latina', product: 'Paracetamol 500 mg', stock: 80, price: 4.6 },
  { pharmacy: 'Farmacia La Latina', product: 'Amoxicilina 500 mg', stock: 20, price: 9.5 },
  { pharmacy: 'Farmacia La Latina', product: 'Omeprazol 20 mg', stock: 0, price: 6.9 },
  { pharmacy: 'Farmacia La Latina', product: 'Vitamina C 1000 mg', stock: 35, price: 11.2 },
  { pharmacy: 'Farmacia La Latina', product: 'Vitamina D 1000 UI', stock: 15, price: 12.9 },

  { pharmacy: 'Farmacia Salamanca', product: 'Ibuprofeno 400 mg', stock: 0, price: 7.1 },
  { pharmacy: 'Farmacia Salamanca', product: 'Azitromicina 500 mg', stock: 6, price: 12.9 },
  { pharmacy: 'Farmacia Salamanca', product: 'Salbutamol 100 mcg', stock: 18, price: 6.1 },
  { pharmacy: 'Farmacia Salamanca', product: 'Hidrocortisona crema 1%', stock: 30, price: 9.2 },
  { pharmacy: 'Farmacia Salamanca', product: 'Protector solar SPF 50', stock: 10, price: 16.8 },

  { pharmacy: 'Farmacia Chamberí', product: 'Ibuprofeno 400 mg', stock: 50, price: 6.2 },
  { pharmacy: 'Farmacia Chamberí', product: 'Azitromicina 500 mg', stock: 9, price: 11.9 },
  { pharmacy: 'Farmacia Chamberí', product: 'Salbutamol 100 mcg', stock: 20, price: 5.4 },
  { pharmacy: 'Farmacia Chamberí', product: 'Hidrocortisona crema 1%', stock: 12, price: 8.1 },
  { pharmacy: 'Farmacia Chamberí', product: 'Protector solar SPF 50', stock: 6, price: 14.5 },

  { pharmacy: 'Farmacia Retiro', product: 'Paracetamol 500 mg', stock: 0, price: 5.1 },
  { pharmacy: 'Farmacia Retiro', product: 'Amoxicilina 500 mg', stock: 7, price: 10.2 },
  { pharmacy: 'Farmacia Retiro', product: 'Omeprazol 20 mg', stock: 18, price: 7.5 },
  { pharmacy: 'Farmacia Retiro', product: 'Vitamina C 1000 mg', stock: 40, price: 10.9 },
  { pharmacy: 'Farmacia Retiro', product: 'Vitamina D 1000 UI', stock: 25, price: 12.4 },

  // Farmacias no aprobadas: sus precios no deben aparecer en el comparador.
  { pharmacy: 'Farmacia Lavapiés', product: 'Paracetamol 500 mg', stock: 50, price: 4.2 },
  { pharmacy: 'Farmacia Moncloa', product: 'Paracetamol 500 mg', stock: 45, price: 4.4 }
];

async function main() {
  // Si no existe la categoria la crea
  const categoryIds = new Map<string, string>();
  for (const name of CATEGORIES) {
    const category = await prisma.category.upsert({
      where: { name },
      update: {},
      create: { name }
    });
    categoryIds.set(name, category.id);
  }

  // Recorre el array PRODUCTS. Comprueba si el producto ya existe por su nombre.
  const productIds = new Map<string, string>();
  for (const item of PRODUCTS) {
    const existing = await prisma.product.findFirst({
      where: { name: item.name }
    });
    const requiresPrescription = 'requiresPrescription' in item && item.requiresPrescription === true;
    const product = existing
      ? await prisma.product.update({
          where: { id: existing.id },
          data: {
            description: item.description,
            ean: item.ean,
            requiresPrescription,
            categoryId: categoryIds.get(item.category)
          }
        })
      : await prisma.product.create({
          data: {
            name: item.name,
            description: item.description,
            ean: item.ean,
            requiresPrescription,
            categoryId: categoryIds.get(item.category)
          }
        });
    productIds.set(item.name, product.id);
  }

  // Recorre el array PHARMACIES. Si la farmacia ya existe por su nombre la
  // actualiza (incluido el estado) para corregir datos de ejecuciones previas;
  // si no existe, la crea.
  const pharmacyIds = new Map<string, string>();
  for (const item of PHARMACIES) {
    const existing = await prisma.pharmacy.findFirst({
      where: { name: item.name }
    });
    const pharmacy = existing
      ? await prisma.pharmacy.update({
          where: { id: existing.id },
          data: {
            address: item.address,
            cp: item.cp,
            lat: item.lat,
            lng: item.lng,
            phone: item.phone,
            description: item.description,
            imageUrl: item.imageUrl,
            status: item.status
          }
        })
      : await prisma.pharmacy.create({ data: item });
    pharmacyIds.set(item.name, pharmacy.id);
  }

  // Recorre cada relación de inventario. Utiliza los mapas anteriores para traducir los nombres de la farmacia y del producto a sus respectivos IDs (pharmacyId y productId).
  for (const row of INVENTORY) {
    const pharmacyId = pharmacyIds.get(row.pharmacy)!;
    const productId = productIds.get(row.product)!;

    await prisma.inventory.upsert({
      where: { pharmacyId_productId: { pharmacyId, productId } },
      create: {
        pharmacyId,
        productId,
        stock: row.stock,
        price: row.price
      },
      update: {
        stock: row.stock,
        price: row.price
      }
    });
  }
  // Cuenta de forma simultánea todos los registros totales de cada tabla con count()
  const [categories, products, pharmacies, inventory] = await Promise.all([
    prisma.category.count(),
    prisma.product.count(),
    prisma.pharmacy.count(),
    prisma.inventory.count()
  ]);

  console.log(
    `Seed listo: ${categories} categorías, ${products} productos, ` +
      `${pharmacies} farmacias, ${inventory} filas de inventario.`
  );
}

main()
  .catch((error) => {
    console.error('Error en el seed:', error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
