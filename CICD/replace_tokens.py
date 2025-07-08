import sys
import os
import re

def load_values(values_path):
    values = {}
    with open(values_path, 'r', encoding='utf-8') as f:
        for line in f:
            stripped = line.strip()
            if not stripped or stripped.startswith('#'):
                continue
            if '=' in stripped:
                key, value = stripped.split('=', 1)
                values[key.strip()] = value.strip()
    return values

def save_values(values_path, values):
    with open(values_path, 'w', encoding='utf-8') as f:
        for key, value in values.items():
            f.write(f"{key} = {value}\n")

def replace_tokens_in_file(target_path, values):
    with open(target_path, 'r', encoding='utf-8') as f:
        content = f.read()
    changes = []
    for key, value in values.items():
        token = f"_%{key}%_"
        # Find all occurrences before replacing
        matches = [m.start() for m in re.finditer(re.escape(token), content)]
        if matches:
            changes.append((token, value, len(matches)))
            content = content.replace(token, value)
    with open(target_path, 'w', encoding='utf-8') as f:
        f.write(content)
    # Show the changes made
    if changes:
        print(f"File: {target_path}")
        for token, value, count in changes:
            print(f"  Replaced {count} occurrence(s) of '{token}' with '{value}'")
    else:
        print(f"File: {target_path} - No tokens replaced.")

if __name__ == "__main__":
    if len(sys.argv) < 3:
        print("Usage: python replace_tokens.py <target_file> <values_file>", file=sys.stderr)
        sys.exit(1)

    try:
        project_root = os.path.realpath(os.getcwd())
        
        target_file = os.path.realpath(sys.argv[1])
        values_file = os.path.realpath(sys.argv[2])

        if not target_file.startswith(project_root) or \
           not values_file.startswith(project_root):
            print("Error: File paths must be within the current project directory.", file=sys.stderr)
            sys.exit(1)

    except FileNotFoundError:
        print("Error: One of the specified files does not exist.", file=sys.stderr)
        sys.exit(1)
        
    values = load_values(values_file)
    replace_tokens_in_file(target_file, values)