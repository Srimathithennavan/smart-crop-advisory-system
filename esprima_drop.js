const fs = require('fs');
const esprima = require('esprima');

const code = fs.readFileSync('farmer-auth/script.js', 'utf8');

let depth = 0;
let lastDropTo1 = 0;

try {
    const tokens = esprima.tokenize(code, { loc: true, tolerant: true });
    for (let t of tokens) {
        if (t.type === 'Punctuator') {
            if (t.value === '{') depth++;
            if (t.value === '}') {
                depth--;
                if (depth === 1) {
                    lastDropTo1 = t.loc.start.line;
                }
            }
        }
    }
} catch (e) { }

console.log(`Last drop to 1 BEFORE 1393 was at line ` + lastDropTo1);
