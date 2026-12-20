const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

test.describe('ORVANIA private manuscript storage policy', () => {
  const migrationPath = path.join(__dirname, '..', 'supabase', 'migrations', '20261218000300_private_author_manuscripts.sql');

  test('legacy catch-all policy excludes both private manuscript buckets', () => {
    const sql = fs.readFileSync(migrationPath, 'utf8');
    expect(sql).toMatch(/drop\s+policy\s+if\s+exists\s+"ORVANIA block legacy manuscript client access"/i);
    expect(sql).toMatch(/create\s+policy\s+"ORVANIA block legacy manuscript client access"[\s\S]*?bucket_id\s+not\s+in\s*\(\s*'orvania-manuscripts'\s*,\s*'author-manuscripts'\s*\)/i);
  });

  test('new private bucket has no anonymous access policy', () => {
    const sql = fs.readFileSync(migrationPath, 'utf8');
    expect(sql).not.toMatch(/create\s+policy[\s\S]{0,300}on\s+storage\.objects[\s\S]{0,160}to\s+anon/i);
    expect(sql).toMatch(/Authors read own private manuscripts/);
    expect(sql).toMatch(/Authors upload own private manuscripts/);
  });
});
