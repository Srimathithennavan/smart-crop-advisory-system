const fs = require('fs');
const vm = require('vm');

try {
    const code = fs.readFileSync('farmer-auth/script.js', 'utf8');
    new vm.Script(code);
    console.log('OK');
} catch (e) {
    if (e instanceof SyntaxError) {
        console.log(`Line: ${e.line || e.lineNumber}`);
        console.log(`Message: ${e.message}`);
        console.log(e.stack.split('\n').slice(0, 5).join('\n'));
    } else {
        console.log(e);
    }
}
