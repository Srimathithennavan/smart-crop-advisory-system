const fs = require('fs');
const acorn = require('acorn');

const code = `
function foo() {
}
const logoutBtn = document.getElementById('logoutBtn');
`;

try {
    acorn.parse(code, { ecmaVersion: 2022 });
    console.log("Mock syntax is perfectly fine!");
} catch (e) {
    console.log(`Syntax Error at ${e.loc.line}:${e.loc.column}`);
    console.log(e.message);
}
