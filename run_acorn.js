
const fs = require('fs');
const acorn = require('acorn');

const code = fs.readFileSync('farmer-auth/script.js', 'utf8');
try {
    acorn.parse(code, { ecmaVersion: 2022 });
    console.log("No syntax errors found by acorn!");
} catch (e) {
    console.log(`Syntax Error at line ${e.loc.line}, column ${e.loc.column}`);
    console.log(e.message);
}
