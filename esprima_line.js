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

            if (t.loc.start.line === 1393) {
                console.log(`At line 1393, before modules.forEach, depth is ${depth}!`);
            }
            if (t.loc.start.line === 1394) {
                console.log(`At line 1394, depth is ${depth}!`);
            }
        }
    }
} catch (e) {
    console.log("Error:", e.message);
}
