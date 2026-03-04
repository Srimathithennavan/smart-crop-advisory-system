const fs = require('fs');

// Esprima handles ES6+ tokenizer beautifully without failing on syntax errors
const esprima = require('esprima');

const code = fs.readFileSync('farmer-auth/script.js', 'utf8');
const lines = code.split('\n');

let counts = { '{': 0, '}': 0, '(': 0, ')': 0, '[': 0, ']': 0 };
let lastParenLine = 0;
let lastBraceLine = 0;
let lastBracketLine = 0;

try {
    const tokens = esprima.tokenize(code, { loc: true, tolerant: true });
    for (let t of tokens) {
        if (t.type === 'Punctuator') {
            if (counts[t.value] !== undefined) {
                counts[t.value]++;
                if (t.value === '(') lastParenLine = t.loc.start.line;
                if (t.value === '{') lastBraceLine = t.loc.start.line;
                if (t.value === '[') lastBracketLine = t.loc.start.line;
            }
        }
    }
} catch (e) {
    console.log("Tokenize failed:", e.message);
}

console.log("Braces: {", counts['{'], "} ", counts['}']);
console.log("Parens: (", counts['('], ") ", counts[')']);
console.log("Bracks: [", counts['['], "] ", counts[']']);
console.log(`Open paren difference: ${counts['('] - counts[')']}`);
console.log(`Open brace difference: ${counts['{'] - counts['}']}`);
console.log(`Open brack difference: ${counts['['] - counts[']']}`);
