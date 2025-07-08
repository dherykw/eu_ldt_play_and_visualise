import sys
import os
import re

def validate_and_resolve_path(user_path, base_dir):
    try:
        resolved_path = os.path.realpath(user_path)
    except FileNotFoundError:
        raise FileNotFoundError(f"One of the specified files does not exist: {user_path}")

    if not resolved_path.startswith(base_dir):
        raise ValueError("File paths must be within the current project directory.")
    
    return resolved_path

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
        
        target_file = validate_and_resolve_path(sys.argv[1], project_root)
        values_file = validate_and_resolve_path(sys.argv[2], project_root)
        
        values = load_values(values_file)
        replace_tokens_in_file(target_file, values)

    except (FileNotFoundError, ValueError) as e:
        print(f"Error: {e}", file=sys.stderr)
        sys.exit(1)