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
    const profileMeta = profileSource.match(/^---\\s*\\n[\\s\\S]*?^name:\\s*([^\\n]+)[\\s\\S]*?^description:\\s*([^\\n]+)[\\s\\S]*?^---/m);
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

if (errors.length) {
  console.error('ORVANIA agent-skill registry validation failed:');
  for (const error of errors) console.error(`- ${error}`);
  process.exitCode = 1;
} else {
  console.log(`ORVANIA agent-skill registry OK: ${skillIds.size} skills, ${profilePaths.size} agent profiles.`);
}
