const fs = require('fs');

try {
    const content = fs.readFileSync('plano-proyecto-propuesta.svg', 'utf8');
    console.log("File size:", content.length, "bytes");
    
    // Check if it starts and ends correctly
    const startStr = content.substring(0, 200);
    const endStr = content.substring(content.length - 200);
    
    console.log("SVG Starts with:", startStr);
    console.log("SVG Ends with:", endStr);
    
    // Check for obvious syntax errors (like unclosed tags, or double svg, etc.)
    const tagCount = (content.match(/<svg/g) || []).length;
    console.log("Occurrences of <svg:", tagCount);
    
    const styleCount = (content.match(/<style/g) || []).length;
    console.log("Occurrences of <style:", styleCount);
    
    const brokenGs = (content.match(/<g[^>]*<text/gi) || []).length;
    console.log("Broken <g tags (missing > before <text):", brokenGs);
    
} catch (e) {
    console.error("Error reading SVG file:", e);
}
