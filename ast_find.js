const fs = require('fs');
const loose = require('acorn-loose');
const walk = require('acorn-walk');

const code = fs.readFileSync('farmer-auth/script.js', 'utf8');
const ast = loose.parse(code, { ecmaVersion: 2022, locations: true });

let problemNode = null;

walk.full(ast, (node) => {
    // We know the problem causes `const logoutBtn = ...` at line 1426 to be parsed incorrectly
    // or inside something else.
    // Let's find the node that spans across 1426.
    if (node.loc && node.loc.start.line < 1426 && node.loc.end.line >= 1426) {
        if (node.type === 'FunctionDeclaration' && node.id && node.id.name === 'initDashboardModules') {
            console.log(`initDashboardModules ends at ${node.loc.end.line}! It swallowed 1426!`);
        }
    }
});

// Let's just print the type of node that covers 1426
let smallestNode = ast;
walk.full(ast, (node) => {
    if (node.loc && node.loc.start.line <= 1426 && node.loc.end.line >= 1426) {
        if (node.loc.end.line - node.loc.start.line < smallestNode.loc.end.line - smallestNode.loc.start.line) {
            smallestNode = node;
        }
    }
});

console.log("Line 1426 is trapped inside:", smallestNode.type, "starting at", smallestNode.loc.start.line);
if (smallestNode.type === 'BlockStatement') {
    console.log("This BlockStatement belongs to a parent spanning:", smallestNode.loc.start.line, "-", smallestNode.loc.end.line);
}
