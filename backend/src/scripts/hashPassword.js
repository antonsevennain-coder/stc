import { hashPassword } from '../services/authService.js';

const inputPassword = process.argv[2];

if (!inputPassword) {
  console.error('Gunakan: npm run password:hash -- <password>');
  process.exit(1);
}

console.log(hashPassword(inputPassword));
