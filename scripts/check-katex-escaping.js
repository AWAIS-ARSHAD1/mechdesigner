#!/usr/bin/env node
/**
 * check-katex-escaping.js
 * =======================
 * Scans formulas.js for dangerous backslash sequences that would be
 * corrupted by JavaScript's string escape processing.
 *
 * The check is simple: inside String.raw`...` templates, every LaTeX
 * backslash command is safe because String.raw preserves literal
 * characters.  But if someone accidentally writes a regular template
 * literal (backticks without String.raw) or a quoted string, then
 * sequences like \r, \b, \t, \n, \f, \0 will silently become
 * control characters.
 *
 * This script:
 *   1. Reads formulas.js
 *   2. Finds every exported string value
 *   3. Checks for control characters (codepoints 0x00–0x1F except
 *      0x0A which is a normal newline in multiline strings)
 *   4. Also checks for any line that defines a string using regular
 *      quotes or non-raw template literals containing backslash
 *      followed by an "escape-able" character  (r, b, t, n, f, 0, v)
 *
 * Exit code 0 = all clear.  Exit code 1 = problems found.
 */

const fs   = require('fs');
const path = require('path');

const FORMULAS_PATH = path.resolve(
  __dirname,
  '..',
  'client',
  'src',
  'constants',
  'formulas.js'
);

let src;
try {
  src = fs.readFileSync(FORMULAS_PATH, 'utf8');
} catch (err) {
  console.error(`❌  Cannot read ${FORMULAS_PATH}: ${err.message}`);
  process.exit(1);
}

const lines  = src.split('\n');
let problems = 0;

// ── Check 1: Any line that uses a regular string (single/double quotes
//    or non-raw backtick) AND contains a backslash followed by a
//    JS-escape-able character.
const DANGEROUS_ESCAPE = /\\[rbtfnv0]/;

lines.forEach((line, i) => {
  const lineNum = i + 1;
  const trimmed = line.trim();

  // Skip comments and blank lines
  if (trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('*') || !trimmed) return;

  // Skip lines that use String.raw — those are safe by definition
  if (trimmed.includes('String.raw')) return;

  // Skip lines that are pure code (import/export without string content)
  // We only care about lines that define string values
  if (!trimmed.includes("'") && !trimmed.includes('"') && !trimmed.includes('`')) return;

  // Extract string content from the line
  // Look for quoted strings or template literals
  const stringContents = [];

  // Single/double quoted strings
  const quotedStrings = trimmed.match(/(['"])(?:(?!\1|\\).|\\.)*\1/g);
  if (quotedStrings) stringContents.push(...quotedStrings);

  // Non-raw template literals (backticks NOT preceded by String.raw)
  // Simple heuristic: if the line has backticks but no String.raw
  const hasBackticks = trimmed.includes('`');
  const hasStringRaw = trimmed.includes('String.raw');
  if (hasBackticks && !hasStringRaw) {
    const tplMatches = trimmed.match(/`[^`]*`/g);
    if (tplMatches) stringContents.push(...tplMatches);
  }

  for (const s of stringContents) {
    if (DANGEROUS_ESCAPE.test(s)) {
      console.error(
        `❌  Line ${lineNum}: Dangerous escape sequence found in non-raw string:`
      );
      console.error(`    ${line}`);
      console.error(`    Match: ${s.match(DANGEROUS_ESCAPE)[0]}`);
      problems++;
    }
  }
});

// ── Check 2: Evaluate formulas.js and inspect the actual runtime
//    values for control characters.
try {
  // We'll use a simple approach: require the file and check each export
  // But formulas.js uses ES modules (export), so we need to transform
  // Let's just check the source text for control chars in string literals
  // Actually, let's do a smarter check on the raw source.

  // For String.raw strings, verify they don't contain actual control characters
  // (which would indicate the source file itself is corrupted)
  const controlCharRegex = /[\x00-\x08\x0B\x0C\x0E-\x1F]/;
  lines.forEach((line, i) => {
    if (controlCharRegex.test(line)) {
      const lineNum = i + 1;
      const charCode = line.match(controlCharRegex)[0].charCodeAt(0);
      console.error(
        `❌  Line ${lineNum}: Source file contains a control character (0x${charCode.toString(16).padStart(2, '0')}):`
      );
      console.error(`    ${JSON.stringify(line)}`);
      problems++;
    }
  });
} catch (err) {
  console.error(`⚠️  Could not perform runtime check: ${err.message}`);
}

// ── Check 3: Verify no component files still have inline math strings
const COMPONENTS_DIR = path.resolve(__dirname, '..', 'client', 'src', 'components');
const INLINE_MATH_PATTERN = /math=\{`[^`]*\\[^\\][^`]*`\}/;

function scanDir(dir) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch { return; }

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      scanDir(fullPath);
    } else if (entry.name.endsWith('.jsx') || entry.name.endsWith('.js')) {
      try {
        const content = fs.readFileSync(fullPath, 'utf8');
        const fileLines = content.split('\n');
        fileLines.forEach((line, i) => {
          // Skip imports from formulas.js
          if (line.includes('formulas')) return;
          // Check for inline math with backslash sequences (not double-escaped)
          if (INLINE_MATH_PATTERN.test(line)) {
            const lineNum = i + 1;
            const relPath = path.relative(path.resolve(__dirname, '..'), fullPath);
            console.warn(
              `⚠️  ${relPath}:${lineNum}: Found inline math string with backslash — consider moving to formulas.js`
            );
            // This is a warning, not an error — won't increment problems
          }
        });
      } catch { /* skip unreadable files */ }
    }
  }
}

scanDir(COMPONENTS_DIR);

// ── Report
console.log('');
if (problems === 0) {
  console.log('✅  All formula strings in formulas.js are clean — no dangerous escape sequences found.');
  console.log(`    Scanned ${lines.length} lines in formulas.js`);
  process.exit(0);
} else {
  console.error(`\n❌  Found ${problems} problem(s). Fix them before proceeding.`);
  process.exit(1);
}
