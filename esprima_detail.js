const fs = require('fs');
const esprima = require('esprima');

const code = fs.readFileSync('farmer-auth/script.js', 'utf8');

let depth = 0;

try {
    const tokens = esprima.tokenize(code, { loc: true, tolerant: true });
    for (let t of tokens) {
        if (t.type === 'Punctuator') {
            if (t.value === '{') depth++;
            if (t.value === '}') depth--;
            if (t.loc.start.line >= 1362 && t.loc.start.line <= 1442) {
                if (t.value === '{' || t.value === '}') {
                    console.log(`Line ${t.loc.start.line}: ${t.value} -> Depth ${depth}`);
                }
            }
        }
    }
} catch (e) {
    console.log("Error:", e.message);
}
