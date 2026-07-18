const fs = require('fs');
const content = fs.readFileSync('plano-proyecto-propuesta.svg', 'utf8');

// Check the 3 lot classes
const styleMatch = content.match(/<style[^>]*>([\s\S]*?)<\/style>/i);
const css = styleMatch ? styleMatch[1] : '';

['st1126', 'st1127', 'st1249', 'st1215'].forEach(cls => {
    const m = css.match(new RegExp(`[^}]*\\.${cls}[^{]*{[^}]*}`));
    console.log(`\n.${cls}:`, m ? m[0].trim().substring(0, 200) : 'NOT FOUND');
});

// Count how many lotes use each class
let d=0, p=0, lotesEnd=-1;
const lotesStart = content.indexOf('id="LOTES"');
let gS = content.lastIndexOf('<g', lotesStart);
let pp=gS;
while(pp<content.length){const o=content.indexOf('<g',pp+1),c=content.indexOf('</g>',pp+1);if(c===-1)break;if(o!==-1&&o<c){d++;pp=o;}else{if(d===0){lotesEnd=c+4;break;}d--;pp=c;}}
const lc = content.substring(gS, lotesEnd);

['st1126','st1249','st1215'].forEach(cls => {
    const count = (lc.match(new RegExp(`class="${cls}"`, 'g')) || []).length;
    console.log(`\n${cls}: ${count} lot shapes`);
});

// Get PISTAS classes
const pistasStart = content.indexOf('id="PISTAS"');
const pgS = content.lastIndexOf('<g', pistasStart);
const pSample = content.substring(pgS, pgS + 500);
const pClasses = [...new Set([...pSample.matchAll(/class="([^"]+)"/gi)].map(m=>m[1]))];
console.log('\nPISTAS classes:', pClasses);

// Get AREA_VERDE classes (sample first 500 chars of the group)
const avStart = content.indexOf('id="AREA_VERDE"');
const avGS = content.lastIndexOf('<g', avStart);
const avSample = content.substring(avGS, avGS + 1000);
const avClasses = [...new Set([...avSample.matchAll(/class="([^"]+)"/gi)].map(m=>m[1]))];
console.log('\nAREA_VERDE sample classes:', avClasses.slice(0, 15));
avClasses.slice(0, 5).forEach(cls => {
    const m = css.match(new RegExp(`[^}]*\\.${cls}[^{]*{[^}]*}`));
    if(m) console.log(` .${cls}:`, m[0].trim().substring(0, 120));
});
