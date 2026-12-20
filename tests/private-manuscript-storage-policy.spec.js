const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

test.describe('ORVANIA private manuscript storage policy', () => {
  const migrationPath = path.join(__dirname, '..', 'supabase', 'migrations', '20261218000300_private_author_manuscripts.sql');

  test('legacy manuscript isolation remains restrictive and only blocks the retired bucket', () => {
    const sql = fs.readFileSync(migrationPath, 'utf8');
    expect(sql).toMatch(/drop\s+policy\s+if\s+exists\s+"ORVANIA block legacy manuscript client access"/i);
    expect(sql).toMatch(/create\s+policy\s+"ORVANIA block legacy manuscript client access"[\s\S]*?on\s+storage\.objects\s+as\s+restrictive[\s\S]*?bucket_id\s*<>\s*'orvania-manuscripts'/i);
    expect(sql).not.toMatch(/create\s+policy\s+"ORVANIA block legacy manuscript client access"[\s\S]*?as\s+permissive/i);
    expect(sql).not.toMatch(/bucket_id\s+not\s+in\s*\(\s*'orvania-manuscripts'\s*,\s*'author-manuscripts'\s*\)/i);
  });

  test('new private bucket is governed only by authenticated author policies', () => {
    const sql = fs.readFileSync(migrationPath, 'utf8');
    expect(sql).not.toMatch(/create\s+policy\s+"Authors (?:read|upload|update|delete) own private manuscripts"[\s\S]{0,180}to\s+anon/i);
    expect(sql).toMatch(/Authors read own private manuscripts[\s\S]*?to authenticated/i);
    expect(sql).toMatch(/Authors upload own private manuscripts[\s\S]*?to authenticated/i);
  });

  test('bucket configuration is preflighted without direct writes to Supabase Storage metadata', () => {
    const sql = fs.readFileSync(migrationPath, 'utf8');
    expect(sql).toMatch(/Create the private author-manuscripts bucket in Supabase Storage before applying/i);
    expect(sql).not.toMatch(/insert\s+into\s+storage\.buckets/i);
    expect(sql).not.toMatch(/update\s+storage\.buckets/i);
    expect(sql).not.toMatch(/delete\s+from\s+storage\.buckets/i);
    expect(sql).not.toMatch(/alter\s+table\s+storage\.objects/i);
  });
});
