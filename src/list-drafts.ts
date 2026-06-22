import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const drafts = await prisma.product.findMany({
    where: { status: 'DRAFT' },
    select: {
      id: true,
      name: true,
      sku: true,
    },
  });

  console.log(`Found ${drafts.length} draft products:\n`);
  for (const d of drafts) {
    console.log(`- ${d.name} (${d.sku})`);
  }
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
