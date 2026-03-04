import subprocess
import os

with open('farmer-auth/script.js', 'r', encoding='utf-8') as f:
    lines = f.readlines()

# A JS file might fail if cut arbitrarily, but we can search for blocks.
# Better yet, let's just install acorn via npm temporarily in the folder!
os.system('npm install acorn')

acorn_script = """
const fs = require('fs');
const acorn = require('acorn');

const code = fs.readFileSync('farmer-auth/script.js', 'utf8');
try {
    acorn.parse(code, { ecmaVersion: 2022 });
    console.log("No syntax errors found by acorn!");
} catch (e) {
    console.log(`Syntax Error at line ${e.loc.line}, column ${e.loc.column}`);
    console.log(e.message);
}
"""

with open('run_acorn.js', 'w', encoding='utf-8') as f:
    f.write(acorn_script)

result = subprocess.run(['node', 'run_acorn.js'], capture_output=True, text=True)
print(result.stdout)
print(result.stderr)
