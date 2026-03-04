const fs = require('fs');
const esprima = require('esprima');

const code = fs.readFileSync('farmer-auth/script.js', 'utf8');

let depth = 0;

try {
    const tokens = esprima.tokenize(code, { loc: true, tolerant: true });
    for (let t of tokens) {
        if (t.type === 'Punctuator') {
            if (t.value === '{') depth++;
            if (t.value === '}') {
                depth--;
                if (depth < 0) {
                    console.log(`FATAL: Extra '}' at line ${t.loc.start.line}!`);
                    process.exit(0);
                }
            }
        }
    }
} catch (e) {
    console.log("Error:", e.message);
}
