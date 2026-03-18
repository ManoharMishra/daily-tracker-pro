/**
 * Seed script: creates test users and sample data.
 * Requires DATABASE_URL in .env and migrations applied (e.g. npm run prisma:migrate).
 */
import 'dotenv/config';
import { PrismaClient, UserRole } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcrypt';

const datasourceUrl = process.env.DATABASE_URL;
if (!datasourceUrl) {
  throw new Error('DATABASE_URL is required for seed. Set it in .env');
}

const adapter = new PrismaPg({ connectionString: datasourceUrl });
const prisma = new PrismaClient({ adapter });

const TEST_PASSWORD = 'password';

async function main() {
  const passwordHash = await bcrypt.hash(TEST_PASSWORD, 10);

  const tech = await prisma.department.upsert({
    where: { name: 'Tech' },
    update: {},
    create: { name: 'Tech' },
  });
  const sales = await prisma.department.upsert({
    where: { name: 'Sales' },
    update: {},
    create: { name: 'Sales' },
  });
  const hr = await prisma.department.upsert({
    where: { name: 'HR' },
    update: {},
    create: { name: 'HR' },
  });
  console.log('Created departments:', tech.name, sales.name, hr.name);

  // Default tracker questions + template + AI config (single-org)
  await prisma.aiQuestion.createMany({
    data: [
      { question: 'What did you complete today?', order: 1 },
      { question: 'What blockers did you hit?', order: 2 },
      { question: 'How did you spend your time?', order: 3 },
      { question: 'What is your plan for next?', order: 4 },
    ],
    skipDuplicates: true,
  });
  const existingTemplate = await prisma.trackerTemplate.findFirst();
  if (!existingTemplate) {
    await prisma.trackerTemplate.create({
      data: {
        templateText: `Completed:\n{{q1}}\n\nBlockers:\n{{q2}}\n\nTime Spent:\n{{q3}}\n\nNext Plan:\n{{q4}}`,
      },
    });
  }
  const existingConfig = await prisma.aiConfig.findFirst();
  if (!existingConfig) {
    await prisma.aiConfig.create({ data: { tone: 'formal', summaryStyle: 'concise' } });
  }

  const admin = await prisma.user.upsert({
    where: { email: 'admin@test.com' },
    update: {},
    create: {
      email: 'admin@test.com',
      name: 'Admin User',
      passwordHash,
      role: UserRole.ADMIN,
      departmentId: hr.id,
    },
  });
  console.log('Created admin:', admin.email);

  const manager = await prisma.user.upsert({
    where: { email: 'manager@test.com' },
    update: {},
    create: {
      email: 'manager@test.com',
      name: 'Manager User',
      passwordHash,
      role: UserRole.MANAGER,
      departmentId: tech.id,
    },
  });
  console.log('Created manager:', manager.email);

  const employee = await prisma.user.upsert({
    where: { email: 'employee@test.com' },
    update: {},
    create: {
      email: 'employee@test.com',
      name: 'Employee User',
      passwordHash,
      role: UserRole.EMPLOYEE,
      managerId: manager.id,
      departmentId: tech.id,
    },
  });
  console.log('Created employee:', employee.email);

  const trackerByEmployee = await prisma.dailyTracker.upsert({
    where: { id: 'seed-tracker-employee-1' },
    update: {},
    create: {
      id: 'seed-tracker-employee-1',
      authorId: employee.id,
      content: 'Completed API review and updated docs. Blocked on design for login screen.',
      visibility: 'MANAGER',
      status: 'PENDING_AI',
      date: new Date(),
    },
  });
  console.log('Created tracker by employee:', trackerByEmployee.id);

  const trackerByManager = await prisma.dailyTracker.upsert({
    where: { id: 'seed-tracker-manager-1' },
    update: {},
    create: {
      id: 'seed-tracker-manager-1',
      authorId: manager.id,
      content: 'Team standup, 1:1s, roadmap planning. Reviewed 3 trackers.',
      visibility: 'MANAGER',
      status: 'PENDING_AI',
      date: new Date(),
    },
  });
  console.log('Created tracker by manager:', trackerByManager.id);

  const task1 = await prisma.task.upsert({
    where: { id: 'seed-task-1' },
    update: {},
    create: {
      id: 'seed-task-1',
      title: 'Complete API integration tests',
      description: 'Add e2e tests for tracker and task endpoints',
      assignedTo: employee.id,
      createdBy: manager.id,
      status: 'OPEN',
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });
  console.log('Created sample task:', task1.title);

  const task2 = await prisma.task.upsert({
    where: { id: 'seed-task-2' },
    update: {},
    create: {
      id: 'seed-task-2',
      title: 'Review Q4 report',
      description: null,
      assignedTo: manager.id,
      createdBy: admin.id,
      status: 'OPEN',
    },
  });
  console.log('Created sample task:', task2.title);

  console.log('\nSeed done. Test users (password: %s):', TEST_PASSWORD);
  console.log('  admin@test.com (ADMIN), manager@test.com (MANAGER), employee@test.com (EMPLOYEE)');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
