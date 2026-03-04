const fs = require('fs');
const acorn = require('acorn');

const lines = fs.readFileSync('farmer-auth/script.js', 'utf8').split('\n');

function checkSlice(startIdx) {
    // Remove lines from startIdx to 802 (inclusive)
    const strippedCode = lines.slice(0, startIdx).join('\n') + '\n' + lines.slice(803).join('\n');
    try {
        acorn.parse(strippedCode, { ecmaVersion: 2022 });
        return true; // Syntax OK -> Bug is inside the removed slice
    } catch (e) {
        return false; // Still Syntax Error -> Bug is before startIdx
    }
}

// Bisection to find exact line
let low = 181;
let high = 802;

while (low < high) {
    let mid = Math.ceil((low + high) / 2);
    // If removing [mid, 802] fixes the syntax, the bad bracket is >= mid
    if (checkSlice(mid)) {
        low = mid;
    } else {
        high = mid - 1;
    }
}

console.log(`The rogue opening bracket is exactly at line ${low + 1} !`);
