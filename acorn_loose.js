const fs = require('fs');
const loose = require('acorn-loose');
const walk = require('acorn-walk');

const code = fs.readFileSync('farmer-auth/script.js', 'utf8');

const ast = loose.parse(code, { ecmaVersion: 2022, locations: true });

let lastGoodLine = 0;
walk.simple(ast, {
    Program(node) {
        // Find the last actual statement in the program
        const stmts = node.body;
        for (let s of stmts) {
            if (s.loc) lastGoodLine = Math.max(lastGoodLine, s.loc.end.line);
        }
    }
});

console.log("Last successfully parsed top-level statement ends at line:", lastGoodLine);
