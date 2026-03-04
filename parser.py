import sys

def check_brackets(filename):
    with open(filename, 'r', encoding='utf-8') as f:
        lines = f.readlines()
        
    stack = []
    
    for i, line in enumerate(lines):
        line_num = i + 1
        
        # very simple parser, ignoring quotes for a moment
        in_string = False
        string_char = None
        
        for char in line:
            if char in ["'", '"', '`']:
                if not in_string:
                    in_string = True
                    string_char = char
                elif string_char == char:
                    in_string = False
            
            if in_string: continue
            
            if char in ['(', '{', '[']:
                stack.append((char, line_num))
            elif char in [')', '}', ']']:
                if not stack:
                    print(f"Unmatched {char} at line {line_num}")
                    return
                last_char, last_line = stack.pop()
                expected = {'(':')', '{':'}', '[':']'}
                if expected[last_char] != char:
                    print(f"Mismatched bracket at line {line_num}: expected {expected[last_char]} but got {char} (opened at line {last_line})")
                    return
                    
    if stack:
        print("Unclosed brackets:")
        for char, line in stack:
            print(f" - {char} opened at line {line}")
    else:
        print("All brackets match.")

check_brackets('farmer-auth/script.js')
