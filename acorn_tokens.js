const fs = require('fs');
const acorn = require('acorn');

const code = fs.readFileSync('farmer-auth/script.js', 'utf8');
const lines = code.split('\n');

let depth = 0;
let lastOkLine = 0;

try {
    for (let token of acorn.tokenizer(code, { ecmaVersion: 2022 })) {
        if (token.type.label === '{') depth++;
        if (token.type.label === '}') depth--;
        if (token.type.label === '(') depth++;
        if (token.type.label === ')') depth--;
        if (token.type.label === '[') depth++;
        if (token.type.label === ']') depth--;

        lastOkLine = token.loc ? token.loc.start.line : 0;
    }
    console.log("Tokens balanced. Depth:", depth);
} catch (e) {
    console.log(`Failed at line ${e.loc ? e.loc.line : 'unknown'}!`);
    console.log(`Block Depth at failure: ${depth}`);
    console.log(e.message);
}
