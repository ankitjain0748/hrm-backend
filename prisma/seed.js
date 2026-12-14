const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  const adminPassword = await bcrypt.hash('Admin@123', 10);
  const empPassword = await bcrypt.hash('Emp@123', 10);

  // 1. Seed Admin
  await prisma.user.upsert({
    where: { email: 'admin@hrms.com' },
    update: {},
    create: {
      email: 'admin@hrms.com',
      passwordHash: adminPassword,
      role: 'ADMIN',
    },
  });

  // 2. Seed Sample Employee
  await prisma.user.upsert({
    where: { email: 'rahul@hrms.com' },
    update: {},
    create: {
      email: 'rahul@hrms.com',
      passwordHash: empPassword,
      role: 'EMPLOYEE',
      employee: {
        create: {
          empCode: 'EMP001',
          fullName: 'Rahul Sharma',
          phone: '9876543210',
          department: 'Engineering',
          designation: 'Software Developer',
          salary: 55000,
        },
      },
    },
  });

  console.log('Seeded Admin (admin@hrms.com / Admin@123) and Employee (rahul@hrms.com / Emp@123)');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });