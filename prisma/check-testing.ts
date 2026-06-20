import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const ids = ["43912da9-2e65-4c2a-8421-5fbb0d182165", "9cc3bf56-787b-4e2b-87c5-513ee22b08f8"];
  const products = await prisma.product.findMany({
    where: { id: { in: ids } },
    select: {
      id: true,
      name: true,
      sku: true,
      variationLabel: true,
      variationLayout: true,
      modelLabel: true,
      modelLayout: true,
      variations: {
        select: {
          id: true,
          label: true,
          linkedProductId: true,
          productId: true
        }
      },
      linkedVariations: {
        select: {
          id: true,
          label: true,
          linkedProductId: true,
          productId: true
        }
      }
    }
  });
  console.log(JSON.stringify(products, null, 2));
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
