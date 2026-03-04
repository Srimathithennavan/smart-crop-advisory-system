const fs = require('fs');
const acorn = require('acorn');

const code = fs.readFileSync('farmer-auth/script.js', 'utf8');

try {
    acorn.parse(code, { ecmaVersion: 2022 });
    console.log("Syntax is perfectly fine!");
} catch (e) {
    console.log(`Syntax Error at ${e.loc.line}:${e.loc.column}`);
    console.log(`Message: ${e.message}`);
    // Print the exact characters around the error position
    const start = Math.max(0, e.pos - 50);
    const end = Math.min(code.length, e.pos + 50);
    console.log("--- CONTEXT ---");
    console.log(code.substring(start, end));
    console.log("---------------");
}
