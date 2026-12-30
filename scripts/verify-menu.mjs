import fs from 'node:fs';
import path from 'node:path';

const data = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'src/data/menu.json'), 'utf8'));
const catIds = new Set(data.categories.map((c) => c.id));
const seenIds = new Set();
const errors = [];

for (const item of data.items) {
  if (!item.id || seenIds.has(item.id)) errors.push(`Duplicate or missing id: ${item.id}`);
  seenIds.add(item.id);
  if (!item.name) errors.push(`Missing name on ${item.id}`);
  if (!catIds.has(item.category)) errors.push(`Invalid category "${item.category}" on ${item.id}`);

  if (Array.isArray(item.variants) && item.variants.length > 0) {
    for (const v of item.variants) {
      if (typeof v.price !== 'number' || Number.isNaN(v.price) || v.price <= 0) {
        errors.push(`Invalid variant price on ${item.id}/${v.id}`);
      }
    }
  } else if (typeof item.price !== 'number' || Number.isNaN(item.price) || item.price <= 0) {
    errors.push(`Invalid price on ${item.id}`);
  }
}

const byCategory = {};
for (const c of data.categories) byCategory[c.id] = 0;
for (const item of data.items) byCategory[item.category]++;

const emptyCats = Object.entries(byCategory).filter(([, count]) => count === 0);
if (emptyCats.length > 0) {
  errors.push(`Empty categories: ${emptyCats.map(([c]) => c).join(', ')}`);
}

if (errors.length > 0) {
  console.error('Menu verification FAILED:\n' + errors.join('\n'));
  process.exit(1);
}

console.log(`Menu verification PASSED: ${data.categories.length} categories, ${data.items.length} dishes/drinks.`);
for (const [cat, count] of Object.entries(byCategory)) {
  console.log(`  - ${cat}: ${count}`);
}
