#!/usr/bin/env node
import { randomBytes, randomUUID, pbkdf2Sync } from 'node:crypto';
import { MongoClient } from 'mongodb';
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

// Load environment variables from .env.local
dotenv.config({ path: path.join(rootDir, '.env.local') });

const uri = process.env.MONGODB_URI || process.env.DATABASE_URL;
if (!uri) {
  console.error('\n❌ ERROR: MONGODB_URI is not set.');
  console.error('Please configure your MongoDB connection string in .env.local first.\n');
  process.exit(1);
}

// Parse custom arguments or use defaults
// Password MUST be at least 14 characters to satisfy ThinkLab CMS rules
const args = process.argv.slice(2);
let email = process.env.DEFAULT_ADMIN_EMAIL || 'admin@thinklab.com';
let password = process.env.DEFAULT_ADMIN_PASSWORD || '';

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--email' && args[i + 1]) email = args[i + 1];
  if (args[i] === '--password' && args[i + 1]) password = args[i + 1];
}

/** Reads a line from the terminal without echoing it, so the password never appears on screen or in shell history. */
function promptHidden(question) {
  return new Promise((resolve) => {
    const { stdin, stdout } = process;
    stdout.write(question);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');
    let value = '';
    const onData = (chunk) => {
      for (const ch of chunk) {
        if (ch === '\r' || ch === '\n') {
          stdin.setRawMode(false);
          stdin.pause();
          stdin.off('data', onData);
          stdout.write('\n');
          resolve(value);
          return;
        }
        if (ch === '\u0003') {
          stdout.write('\n');
          process.exit(130);
        }
        if (ch === '\u007f' || ch === '\b') value = value.slice(0, -1);
        else value += ch;
      }
    };
    stdin.on('data', onData);
  });
}

// --prompt: ask for the new password (twice) without showing it, instead of reading it
// from --password / DEFAULT_ADMIN_PASSWORD.
if (args.includes('--prompt')) {
  if (!process.stdin.isTTY) {
    console.error('\n❌ ERROR: --prompt needs an interactive terminal.\n');
    process.exit(1);
  }
  password = await promptHidden(`New password for ${email}: `);
  const again = await promptHidden('Type it again: ');
  if (password !== again) {
    console.error('\n❌ ERROR: The two passwords do not match. Nothing was changed.\n');
    process.exit(1);
  }
}

if (!password) {
  console.error('\n❌ ERROR: No password given. Use --prompt, set DEFAULT_ADMIN_PASSWORD, or pass --password <value>.\n');
  process.exit(1);
}

if (password.length < 14) {
  console.error('\n❌ ERROR: Password must be at least 14 characters long.\n');
  process.exit(1);
}

if (!email.includes('@')) {
  console.error('\n❌ ERROR: Invalid email address.\n');
  process.exit(1);
}

async function seed() {
  console.log('Connecting to MongoDB Atlas...');
  const client = new MongoClient(uri);

  try {
    await client.connect();
    const db = client.db('thinklab');

    // 1. Ensure indexes
    await Promise.allSettled([
      db.collection('cms_users').createIndex({ email: 1 }, { unique: true }),
      db.collection('cms_documents').createIndex({ kind: 1, slug: 1 }, { unique: true }),
      db.collection('cms_sessions').createIndex({ token: 1 }, { unique: true }),
    ]);

    // 2. Hash password exactly like hashPassword() in src/lib/cms/auth.ts (PBKDF2, the
    // format that verifies reliably on Cloudflare Workers; the older scrypt format may not).
    const salt = randomBytes(16).toString('hex');
    const hash = pbkdf2Sync(password, salt, 1000, 32, 'sha256').toString('hex');
    const storedHash = `pbkdf2:${salt}:${hash}`;

    const normalizedEmail = email.toLowerCase().trim();

    // 3. Upsert admin user and invalidate existing sessions for that email
    await db.collection('cms_users').updateOne(
      { email: normalizedEmail },
      {
        $set: {
          password: storedHash,
          role: 'admin',
        },
        $setOnInsert: {
          id: randomUUID(),
          email: normalizedEmail,
        },
      },
      { upsert: true }
    );
    await db.collection('cms_sessions').deleteMany({ email: normalizedEmail });

    const origin = process.env.CMS_ORIGIN || 'http://localhost:3000';

    console.log('\n==================================================');
    console.log('🎉 ThinkLab Studio Admin Account Ready on MongoDB!');
    console.log('==================================================');
    console.log(` Admin URL:  ${origin}/admin`);
    console.log(` Email:      ${normalizedEmail}`);
    console.log(' Password:   [updated from DEFAULT_ADMIN_PASSWORD / --password]');
    console.log('==================================================\n');
  } catch (err) {
    console.error('\n❌ Failed to seed admin user:', err.message);
    process.exit(1);
  } finally {
    await client.close();
  }
}

seed();
