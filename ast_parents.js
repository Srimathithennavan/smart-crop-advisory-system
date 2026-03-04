const fs = require('fs');
const loose = require('acorn-loose');
const walk = require('acorn-walk');

const code = fs.readFileSync('farmer-auth/script.js', 'utf8');
const ast = loose.parse(code, { ecmaVersion: 2022, locations: true });

let parents = [];

walk.ancestor(ast, {
    Identifier(node, state) {
        if (node.loc.start.line === 1426 && (node.name === 'const' || node.name === 'logoutBtn' || code.substring(node.start, node.end) === 'logoutBtn')) {
            console.log("Found identifier at 1426!");
            for (let i = state.length - 1; i >= Math.max(0, state.length - 5); i--) {
                const parent = state[i];
                console.log(`Parent: ${parent.type} (Lines ${parent.loc.start.line}-${parent.loc.end.line})`);
                if (parent.type === 'CallExpression' || parent.type === 'FunctionDeclaration') {
                    console.log(code.substring(parent.loc.start.column, parent.loc.start.column + 100).split('\n')[0]);
                }
            }
        }
    }
});
