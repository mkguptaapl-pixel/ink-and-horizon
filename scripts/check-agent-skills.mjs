import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const registryPath = path.join(root, 'config/orvania-agent-skill-registry.json');
const registry = JSON.parse(fs.readFileSync(registryPath, 'utf8'));
const errors = [];
const skillIds = new Set(registry.skills || []);
const profilePaths = new Set(Object.keys(registry.agents || {}));

for (const id of skillIds) {
  const file = path.join(root, '.agents/skills', id, 'SKILL.md');
  if (!fs.existsSync(file)) { errors.push(`Missing skill file: ${file}`); continue; }
  const source = fs.readFileSync(file, 'utf8');
  const match = source.match(/^---\s*\n[\s\S]*?^name:\s*([^\n]+)[\s\S]*?^---/m);
  if (!match || match[1].trim() !== id) errors.push(`Skill frontmatter name mismatch: ${id}`);
}
for (const [profile, required] of Object.entries(registry.agents || {})) {
  const file = path.join(root, '.github/agents', profile);
  if (!fs.existsSync(file)) errors.push(`Missing agent profile: ${file}`);
  else {
    const profileSource = fs.readFileSync(file, 'utf8');
    const profileMeta = profileSource.match(/^---\s*\n[\s\S]*?^name:\s*([^\n]+)[\s\S]*?^description:\s*([^\n]+)[\s\S]*?^---/m);
    if (!profileMeta) errors.push(`Agent profile is missing YAML name/description frontmatter: ${profile}`);
  }
  for (const skill of required) if (!skillIds.has(skill)) errors.push(`Unknown skill '${skill}' mapped to ${profile}`);
}
function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}
const actualSkills = walk(path.join(root, '.agents/skills')).filter(file => path.basename(file) === 'SKILL.md').map(file => path.relative(path.join(root, '.agents/skills'), path.dirname(file)).split(path.sep).join('/'));
for (const id of actualSkills) if (!skillIds.has(id)) errors.push(`Unregistered skill directory: ${id}`);
const actualProfiles = fs.readdirSync(path.join(root, '.github/agents')).filter(name => name.endsWith('.agent.md'));
for (const profile of actualProfiles) if (!profilePaths.has(profile)) errors.push(`Unregistered agent profile: ${profile}`);

// Agent Office directory metadata is part of the same canonical registry.
const requiredDepartments = [
  'executive-office','technology','quality-assurance','publishing',
  'creative-studio','marketing','finance','legal-compliance'
];
const departments = registry.departments || [];
const departmentIds = new Set(departments.map(item => item.code));
if (departments.length !== 8 || departmentIds.size !== 8) {
  errors.push('Agent Office registry must define exactly eight unique departments');
}
for (const code of requiredDepartments) {
  if (!departmentIds.has(code)) errors.push(`Missing Agent Office department: ${code}`);
}
const metadata = registry.agent_metadata || {};
for (const profile of profilePaths) {
  const entry = metadata[profile];
  if (!entry) { errors.push(`Missing Agent Office metadata for profile: ${profile}`); continue; }
  if (!departmentIds.has(entry.department)) errors.push(`Unknown department for ${profile}: ${entry.department}`);
  if (!entry.designation || typeof entry.designation !== 'string') errors.push(`Missing designation for ${profile}`);
  if (!/^ORV-[A-Z0-9-]{3,40}$/.test(entry.agent_key || '')) errors.push(`Invalid Agent Office key for ${profile}`);
}
for (const profile of Object.keys(metadata)) {
  if (!profilePaths.has(profile)) errors.push(`Agent Office metadata references an unknown profile: ${profile}`);
}
const agentKeys = Object.values(metadata).map(entry => entry.agent_key);
if (new Set(agentKeys).size !== agentKeys.length) errors.push('Agent Office agent keys must be unique');

const officeSchemaPath = path.join(root, 'supabase/migrations/20261219000100_agent_office_governance.sql');
const officeSeedPath = path.join(root, 'supabase/migrations/20261219000200_agent_office_registry_seed.sql');
if (!fs.existsSync(officeSchemaPath) || !fs.existsSync(officeSeedPath)) {
  errors.push('Missing Agent Office governance schema or canonical directory seed migration');
} else {
  const schemaMigration = fs.readFileSync(officeSchemaPath, 'utf8');
  const seedMigration = fs.readFileSync(officeSeedPath, 'utf8');
  if (!/status text not null default 'idle'/.test(schemaMigration)
      || !/verification_status text not null default 'unverified'/.test(schemaMigration)
      || !/runtime_status text not null default 'not_connected'/.test(schemaMigration)
      || !/permission_level smallint not null default 0/.test(schemaMigration)) {
    errors.push('Agent Office profile seeds must default to idle, unverified, not connected and L0');
  }
  for (const [profile, entry] of Object.entries(metadata)) {
    const profileSource = fs.readFileSync(path.join(root, '.github/agents', profile), 'utf8');
    const profileFrontmatter = (profileSource.match(/^---\s*\n([\s\S]*?)\n---/) || [])[1] || '';
    const displayName = (profileFrontmatter.match(/^name:\s*(.+)$/m) || [])[1]?.trim() || profile;
    const quote = value => String(value).replaceAll("'", "''");
    const expectedIdentity = `'${entry.agent_key}', '${quote(displayName)}', '.github/agents/${profile}', '${entry.department}'`;
    if (!seedMigration.includes(expectedIdentity)) {
      errors.push(`Agent Office seed migration is missing canonical profile identity: ${profile}`);
    }
    for (const skill of registry.agents[profile] || []) {
      if (!seedMigration.includes(`('${entry.agent_key}', '${skill}')`)) {
        errors.push(`Agent Office seed migration is missing skill ${skill} for ${profile}`);
      }
    }
  }
}

if (errors.length) {
  console.error('ORVANIA agent-skill registry validation failed:');
  for (const error of errors) console.error(`- ${error}`);
  process.exitCode = 1;
} else {
  console.log(`ORVANIA agent-skill registry OK: ${skillIds.size} skills, ${profilePaths.size} agent profiles.`);
}
