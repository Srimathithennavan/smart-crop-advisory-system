const fs = require('fs');
const acorn = require('acorn');

const lines = fs.readFileSync('farmer-auth/script.js', 'utf8').split('\n');

// Try removing all lines from 182 to 1422 (inside initDashboardModules)
// and see if the syntax error still happens.
const strippedCode = lines.slice(0, 181).join('\n') + '\n}\n' + lines.slice(1423).join('\n');

try {
    acorn.parse(strippedCode, { ecmaVersion: 2022 });
    console.log("Syntax is perfectly fine when inner lines are removed!");
} catch (e) {
    console.log(`Still Syntax Error at ${e.loc.line}:${e.loc.column}`);
    console.log(e.message);
}
