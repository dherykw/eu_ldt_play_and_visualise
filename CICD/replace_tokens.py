import sys
import os
import re
import secrets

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

def generate_master_key(target_path):
    with open(target_path, 'r', encoding='utf-8') as f:
        content = f.read()
    master_key = secrets.token_hex(32)
    content = re.sub(
        r'(PRIVATE_MASTER_KEY\s*=\s*).*',
        rf'\g<1>{master_key}',
        content
    )
    with open(target_path, 'w', encoding='utf-8') as f:
        f.write(content)

if __name__ == "__main__":
    if len(sys.argv) < 3:
        print("Usage: python replace_tokens.py <target_file> <values_file>", file=sys.stderr)
        sys.exit(1)

    try:
        base_dir = os.path.abspath(os.getcwd())

        target_path_from_user = sys.argv[1]
        values_path_from_user = sys.argv[2]
        
        if '..' in os.path.normpath(target_path_from_user).split(os.sep) or \
           '..' in os.path.normpath(values_path_from_user).split(os.sep):
             raise ValueError("Path Traversal characters ('..') are not allowed.")

        abs_target_path = os.path.abspath(os.path.join(base_dir, target_path_from_user))
        abs_values_path = os.path.abspath(os.path.join(base_dir, values_path_from_user))
        
        if os.path.commonpath([abs_target_path, base_dir]) != base_dir or \
           os.path.commonpath([abs_values_path, base_dir]) != base_dir:
            raise ValueError("Path Traversal attempt detected. Final path is outside the project directory.")

        values = load_values(abs_values_path)
        replace_tokens_in_file(abs_target_path, values)
        generate_master_key(abs_target_path)

    except (FileNotFoundError, ValueError) as e:
        print(f"Error: {e}", file=sys.stderr)
        sys.exit(1)