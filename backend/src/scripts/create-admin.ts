import { PrismaClient, UserRole, UserStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import * as readline from 'readline';

const prisma = new PrismaClient();

function prompt(question: string): Promise<string> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

async function main() {
  const emailArg = process.argv[2] || (await prompt('Admin Email: '));
  const passwordArg = process.argv[3] || (await prompt('Admin Password (min 8 chars): '));
  const firstNameArg = process.argv[4] || (await prompt('First Name: ')) || 'System';
  const lastNameArg = process.argv[5] || (await prompt('Last Name: ')) || 'Admin';

  const email = emailArg.toLowerCase();
  if (!email || !email.includes('@')) {
    console.error('Error: Valid email is required.');
    process.exit(1);
  }
  if (!passwordArg || passwordArg.length < 8) {
    console.error('Error: Password must be at least 8 characters.');
    process.exit(1);
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.error(`Error: A user with email ${email} already exists.`);
    process.exit(1);
  }

  const hashedPassword = await bcrypt.hash(passwordArg, 12);

  const admin = await prisma.user.create({
    data: {
      email,
      password: hashedPassword,
      role: UserRole.ADMIN,
      status: UserStatus.ACTIVE,
      profile: {
        create: {
          firstName: firstNameArg,
          lastName: lastNameArg,
        },
      },
    },
    select: {
      id: true,
      email: true,
      role: true,
      status: true,
      createdAt: true,
    },
  });

  console.log('Admin account created successfully:', admin);
}

main()
  .catch((err) => {
    console.error('Failed to create admin account:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

