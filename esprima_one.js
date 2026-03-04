const fs = require('fs');
const esprima = require('esprima');

const code = fs.readFileSync('farmer-auth/script.js', 'utf8');

let depth = 0;
let lastDepth1Line = 0;

try {
    const tokens = esprima.tokenize(code, { loc: true, tolerant: true });
    for (let t of tokens) {
        if (t.type === 'Punctuator') {
            if (t.value === '{') depth++;
            if (t.value === '}') {
                depth--;
                if (depth === 1) {
                    lastDepth1Line = t.loc.start.line;
                }
                if (t.loc.start.line === 1423) {
                    console.log(`At 1423, depth became ${depth}. The last time depth hit 1 was at line ${lastDepth1Line}!`);
                    break;
                }
            }
        }
    }
} catch (e) {
    console.log("Error:", e.message);
}
