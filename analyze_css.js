const fs = require('fs');
const content = fs.readFileSync('plano-proyecto-propuesta.svg', 'utf8');

// Extract the <style> block
const styleMatch = content.match(/<style[^>]*>([\s\S]*?)<\/style>/i);
if (styleMatch) {
    const css = styleMatch[1];
    console.log('Style block size:', css.length, 'chars');
    
    // Find st1126 class (lot color)
    const st1126 = css.match(/\.st1126[^}]*}/);
    console.log('\n.st1126 (lots):', st1126 ? st1126[0] : 'NOT FOUND');

    // Find a few more lot-related classes
    const classes = ['st1557', 'st2042', 'st1532', 'st1220', 'st2003'];
    classes.forEach(c => {
        const m = css.match(new RegExp(`\\.${c}[^}]*}`));
        console.log(`\n.${c}:`, m ? m[0].substring(0, 120) : 'NOT FOUND');
    });

    // Sample first 500 chars of style
    console.log('\n--- First 300 chars of style ---');
    console.log(css.substring(0, 300));
} else {
    console.log('No <style> block found');
}

// Check how lots reference their class
const lotesStart = content.indexOf('id="LOTES"');
const gS = content.lastIndexOf('<g', lotesStart);
const sample = content.substring(gS, gS + 600);
console.log('\n--- LOTES group opening (600 chars) ---');
console.log(sample);

// Find all unique class names used in LOTES
let d=0, p=gS, lotesEnd=-1;
while(p<content.length){const o=content.indexOf('<g',p+1),c=content.indexOf('</g>',p+1);if(c===-1)break;if(o!==-1&&o<c){d++;p=o;}else{if(d===0){lotesEnd=c+4;break;}d--;p=c;}}
if(lotesEnd!==-1){
    const lc = content.substring(gS, lotesEnd);
    const classes = [...new Set([...lc.matchAll(/class="([^"]+)"/gi)].map(m=>m[1]))];
    console.log('\nClasses used in LOTES:', classes);
}
