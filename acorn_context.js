const fs = require('fs');
const acorn = require('acorn');

const code = fs.readFileSync('farmer-auth/script.js', 'utf8');

let out = "";
try {
    acorn.parse(code, { ecmaVersion: 2022 });
    out = "Syntax is perfectly fine!";
} catch (e) {
    out += `Syntax Error at ${e.loc.line}:${e.loc.column}\n`;
    out += `${e.message}\n`;
    const lines = code.split('\n');
    const start = Math.max(0, e.loc.line - 15);
    const end = Math.min(lines.length, e.loc.line + 5);
    for (let i = start; i < end; i++) {
        const prefix = (i + 1) === e.loc.line ? '>> ' : '   ';
        out += `${prefix}${i + 1}: ${lines[i]}\n`;
    }
}
fs.writeFileSync('acorn_out.txt', out);
