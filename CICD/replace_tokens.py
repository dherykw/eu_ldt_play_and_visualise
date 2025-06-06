import sys
import re
import os
from collections import defaultdict

# Keywords to consider as sensitive
SENSITIVE_KEYWORDS = ['pass', 'password', 'secret', 'token', 'apikey', 'key', 'clave']

def is_sensitive(key):
    """
    Determines if a key contains any sensitive word clearly delimited:
    - As full words (e.g. 'password')
    - Separated by underscores or dashes (e.g. 'api_key', 'user-password')
    - In camelCase or PascalCase (e.g. 'SecretToken', 'dbApiKey')
    """
    key_lower = key.lower()

    # Convert camelCase and PascalCase to snake_case for easier detection
    normalized = re.sub(r'(?<!^)(?=[A-Z])', '_', key).lower()

    # Split the key on common separators
    parts = re.split(r'[_\-]', normalized)

    return any(word in parts for word in SENSITIVE_KEYWORDS)

def anonymise_value(value):
    """
    Return anonymised value using asterisks. Length preserved for debugging.
    """
    return '*' * len(value) if value else ''

def load_values(values_path):
    """
    Load replacement values from a file in the format KEY=value.
    Ignores lines that are comments (start with '#') or are empty.
    """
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

def replace_tokens(content, values, format_type):
    """
    Replace all tokens in the content based on the selected format.
    Returns the updated content and a summary with counts per token.
    """
    summary = defaultdict(lambda: {'value': '', 'count': 0, 'sensitive': False})

    for token, value in values.items():
        if format_type == 1:
            pattern = r'_%\s*' + re.escape(token) + r'\s*%_'
        elif format_type == 2:
            pattern = r'__' + re.escape(token) + r'__'
        else:
            raise ValueError("Unsupported token format type.")

        matches = re.findall(pattern, content)
        count = len(matches)
        if count > 0:
            content = re.sub(pattern, value, content)
            summary[token]['value'] = value
            summary[token]['count'] = count
            summary[token]['sensitive'] = is_sensitive(token)

    return content, summary

def print_summary(summary):
    """
    Print a summary of replaced tokens with values (anonymised if sensitive)
    and number of occurrences.
    """
    print("\nReplacement summary:")
    if not summary:
        print("No tokens were replaced.")
    else:
        for token, data in summary.items():
            display_value = anonymise_value(data['value']) if data['sensitive'] else data['value']
            label = "(sensitive)" if data['sensitive'] else ""
            print(f"  {token} → '*********' {label} ({data['count']} occurrence{'s' if data['count'] != 1 else ''})")

def main():
    if len(sys.argv) != 4 or not sys.argv[3].startswith('--formato='):
        print("Usage: python reemplazar_tokens.py template.txt values.txt --formato=1|2")
        sys.exit(1)

    template_path = sys.argv[1]
    values_path = sys.argv[2]
    format_type_str = sys.argv[3].split('=')[1]

    try:
        format_type = int(format_type_str)
        if format_type not in [1, 2]:
            raise ValueError
    except ValueError:
        print("Error: --formato must be 1 or 2.")
        sys.exit(1)

    if not os.path.isfile(template_path) or not os.path.isfile(values_path):
        print("One or both of the specified files do not exist.")
        sys.exit(1)

    values_dict = load_values(values_path)
    with open(template_path, 'r', encoding='utf-8') as f:
        content = f.read()

    updated_content, summary = replace_tokens(content, values_dict, format_type)

    with open(template_path, 'w', encoding='utf-8') as f:
        f.write(updated_content)

    print(f"\nTokens successfully replaced in '{template_path}' using format {format_type}.")
    print_summary(summary)

if __name__ == "__main__":
    main()
