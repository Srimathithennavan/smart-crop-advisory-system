const fs = require('fs');
const acorn = require('acorn');

const lines = fs.readFileSync('farmer-auth/script.js', 'utf8').split('\n');

function checkSlice(startIdx, endIdx) {
    // Remove lines from startIdx to endIdx (inclusive)
    const strippedCode = lines.slice(0, startIdx).join('\n') + '\n' + lines.slice(endIdx + 1).join('\n');
    try {
        acorn.parse(strippedCode, { ecmaVersion: 2022 });
        return true; // Syntax OK -> Bug is inside this slice!
    } catch (e) {
        return false; // Still Syntax Error -> Bug is NOT inside this slice (or there are multiple bugs)
    }
}

// Bisection
let low = 181;
let high = 1422;

while (low < high) {
    let mid = Math.floor((low + high) / 2);
    // If we remove [low, mid] and syntax is OK, bug is in [low, mid].
    if (checkSlice(low, mid)) {
        high = mid;
    } else {
        low = mid + 1;
    }
}

console.log(`Bug found at exactly line ${low + 1} !`);
