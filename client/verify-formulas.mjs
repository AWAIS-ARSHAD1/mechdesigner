import katex from 'katex';
import * as formulas from './src/constants/formulas.js';

let allPassed = true;
const formulaKeys = Object.keys(formulas);

console.log(`Verifying ${formulaKeys.length} formulas...`);

for (const key of formulaKeys) {
  const formula = formulas[key];
  if (typeof formula === 'string') {
    try {
      katex.renderToString(formula, { throwOnError: true });
    } catch (e) {
      console.error(`\n❌ Failed: ${key}`);
      console.error(`Error: ${e.message}`);
      console.error(`Source: ${JSON.stringify(formula)}`);
      allPassed = false;
    }
  }
}

if (allPassed) {
  console.log('\nAll formulas render cleanly in KaTeX. ✔');
  process.exit(0);
} else {
  process.exit(1);
}
