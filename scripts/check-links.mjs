// Runs before every build. If links.json has a mistake, the build stops here
// with a plain explanation, and the live page is left untouched.
import { readFileSync } from 'node:fs';

const file = new URL('../src/data/links.json', import.meta.url);
const problems = [];
let sections;

try {
    sections = JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
} catch (err) {
    console.error(`\nsrc/data/links.json isn't valid JSON: ${err.message}`);
    console.error('Look for a missing comma, an extra comma before ] or }, or a missing quote.\n');
    process.exit(1);
}

if (!Array.isArray(sections)) problems.push('The file should start with [ and hold a list of sections.');
else sections.forEach((section, i) => {
    const where = `Section ${i + 1}${section?.title ? ` ("${section.title}")` : ''}`;
    if (typeof section?.title !== 'string' || !section.title.trim()) problems.push(`${where} needs a "title".`);
    if (!Array.isArray(section?.links)) { problems.push(`${where} needs a "links" list.`); return; }
    section.links.forEach((link, j) => {
        const at = `${where}, link ${j + 1}`;
        if (typeof link?.name !== 'string' || !link.name.trim()) problems.push(`${at} needs a "name".`);
        try {
            const u = new URL(link?.url);
            if (!['http:', 'https:', 'mailto:'].includes(u.protocol)) problems.push(`${at} ("${link.name}") has a URL that isn't http, https, or mailto.`);
        } catch { problems.push(`${at} ("${link?.name}") has a missing or broken "url".`); }
    });
});

if (problems.length) {
    console.error('\nsrc/data/links.json needs a fix before the site can build:');
    problems.forEach(p => console.error('  • ' + p));
    console.error('');
    process.exit(1);
}

const count = sections.reduce((n, s) => n + s.links.length, 0);
console.log(`links.json OK: ${sections.length} sections, ${count} links.`);
