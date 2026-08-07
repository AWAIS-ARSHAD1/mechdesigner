import { materials } from './engine/materials.js';

let countComplete = 0;
let countMissing = 0;
let missingList = [];

for (const mat of materials) {
  if (mat.E_GPa != null && mat.rho_gcm3 != null) {
    countComplete++;
  } else {
    countMissing++;
    missingList.push(mat.name);
  }
}

console.log(`Total materials: ${materials.length}`);
console.log(`Complete (E_GPa + rho_gcm3): ${countComplete}`);
console.log(`Missing: ${countMissing}`);
console.log('Missing materials:');
console.log(missingList.join('\n'));
