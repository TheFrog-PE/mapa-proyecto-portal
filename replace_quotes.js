const fs = require('fs');

try {
    let content = fs.readFileSync('plano-proyecto-propuesta.svg', 'utf8');
    
    // Check occurrences of double-quoted Segoe UI
    const doubleCount = (content.match(/"Segoe UI"/g) || []).length;
    const singleCount = (content.match(/'Segoe UI'/g) || []).length;
    console.log(`Before replacement: double quotes count = ${doubleCount}, single quotes count = ${singleCount}`);
    
    if (doubleCount > 0) {
        content = content.replace(/"Segoe UI"/g, "'Segoe UI'");
        fs.writeFileSync('plano-proyecto-propuesta.svg', content);
        
        // Re-read and check
        const newContent = fs.readFileSync('plano-proyecto-propuesta.svg', 'utf8');
        const newDoubleCount = (newContent.match(/"Segoe UI"/g) || []).length;
        const newSingleCount = (newContent.match(/'Segoe UI'/g) || []).length;
        console.log(`After replacement: double quotes count = ${newDoubleCount}, single quotes count = ${newSingleCount}`);
    } else {
        console.log("No double-quoted Segoe UI found.");
    }
} catch (e) {
    console.error("Error during quote replacement:", e);
}
