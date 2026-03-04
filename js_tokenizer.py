import re
import sys

def find_mismatch(filepath):
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    # Strip comments and string literals to leave only brackets and structural tokens
    # Note: this is a heuristic to get the exact unclosed bracket quickly in JS
    
    # 1. Strip block comments
    content = re.sub(r'/\*.*?\*/', '', content, flags=re.DOTALL)
    
    # 2. Strip inline comments
    content = re.sub(r'//.*$', '', content, flags=re.MULTILINE)
    
    # 3. Strip regex literals (very naive, assumes /.../ is a regex if no space before)
    # 4. Strip string literals ('', "", ``)
    # A full tokenizer is hard, but we can do a simple state machine:
    
    in_single_quote = False
    in_double_quote = False
    in_template_literal = False
    escape_next = False
    
    stack = []
    
    line_num = 1
    
    for i, char in enumerate(content):
        if char == '\n':
            line_num += 1
            
        if escape_next:
            escape_next = False
            continue
            
        if char == '\\':
            escape_next = True
            continue
            
        if in_single_quote:
            if char == "'": in_single_quote = False
            continue
            
        if in_double_quote:
            if char == '"': in_double_quote = False
            continue
            
        if in_template_literal:
            if char == '`': in_template_literal = False
            # Wait, template literals can have ${...}.
            # To handle ${...}, we should push it onto a state stack, but for finding the basic error,
            # JS syntax errors inside ${} are rare in this file. Let's just skip everything in `.
            # But wait, we DID use template literals with HTML that contains brackets!
            # If we skip everything inside `, we miss brackets inside ${...}!
            # Actually, `newsList.innerHTML = newsData.map(n => \` ... ${n.headline} ... \`).join('')`
            # If we just treat `/` as string, let's just do it.
            if char == '$' and i + 1 < len(content) and content[i+1] == '{':
                # entered ${...}, so we are no longer purely in string text
                in_template_literal = False
                stack.append(('${', line_num)) # Treat ${ as open bracket
            continue
            
        # Check if entering string
        if char == "'": in_single_quote = True; continue
        if char == '"': in_double_quote = True; continue
        if char == '`': in_template_literal = True; continue
        
        # Now we're in code
        if char in "({[":
            stack.append((char, line_num))
        elif char in ")}]":
            if not stack:
                print(f"Extra closing bracket '{char}' at line {line_num}!")
                return
            
            top_char, top_line = stack.pop()
            
            if char == '}':
                if top_char == '${':
                    in_template_literal = True # go back to string
                    continue
                elif top_char != '{':
                    print(f"Mismatched bracket at line {line_num}: found '{char}' but expected to close '{top_char}' from line {top_line}")
                    return
            elif char == ')':
                if top_char != '(':
                    print(f"Mismatched bracket at line {line_num}: found '{char}' but expected to close '{top_char}' from line {top_line}")
                    return
            elif char == ']':
                if top_char != '[':
                    print(f"Mismatched bracket at line {line_num}: found '{char}' but expected to close '{top_char}' from line {top_line}")
                    return

    if stack:
        print("Unclosed brackets left:")
        for c, l in stack:
            print(f"'{c}' at line {l}")
    else:
        print("All brackets perfectly balanced!")

find_mismatch('farmer-auth/script.js')
