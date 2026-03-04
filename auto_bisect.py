import subprocess
import os

with open('farmer-auth/script.js', 'r', encoding='utf-8') as f:
    lines = f.readlines()

def check_syntax(code_str):
    with open('temp.js', 'w', encoding='utf-8') as tf:
        tf.write(code_str)
    res = subprocess.run(['node', '-e', 'require("acorn").parse(require("fs").readFileSync("temp.js", "utf8"), {ecmaVersion: 2022})'], capture_output=True, text=True)
    return res.returncode == 0

# If we just add "}" one by one at the end of the file, we can see how many are missing!
code = "".join(lines)
missing_braces = 0

while missing_braces < 10:
    if check_syntax(code + ("}" * missing_braces)):
        print(f"Missing exactly {missing_braces} closing braces '}}'!")
        break
    missing_braces += 1

# If it's a ')' or something else, let's try appending combinations:
combinations = ["}", "})", "});", "}", ")}", "}))", "}", "}"]
for combo in combinations:
    if check_syntax(code + combo):
        print(f"Adding '{combo}' to the EOF fixes the syntax!")
        break

print("Checking where the error originated by truncating...")
# If we truncate the file, we can find the exact line that introduces the BAD token.
for i in range(1415, 1435):
    if not check_syntax("".join(lines[:i])):
        pass
        # print(f"Fails at {i}")
