import { execSync } from 'node:child_process';

// Перед усіма тестами: застосувати міграції до тестової бази (prisma створить її, якщо немає).
export default function setup() {
  const url = process.env.TEST_DATABASE_URL ?? 'postgresql://trustmaster:trustmaster@localhost:5432/trustmaster_test?schema=public';
  execSync('npx prisma migrate deploy', { stdio: 'inherit', env: { ...process.env, DATABASE_URL: url } });
}
