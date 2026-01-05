import os

files_to_clean = [
    "StorageContext.tsx",
    "ai.ts",
    "ai_providers.ts",
    "index.ts",
    "notifications.ts",
    "progress.ts"
]

for filename in files_to_clean:
    if not os.path.exists(filename):
        continue
        
    with open(filename, 'rb') as f:
        content = f.read()
        
    # Find the start of the text. 
    # Logic: Look for the first standard import/export/comment
    # Common starts: 'import', 'export', 'const', '//', 'type', 'interface'
    
    starts = [b'import', b'export', b'const', b'//', b'type', b'interface', b'module.exports']
    
    idx = -1
    best_start = 100000
    
    for s in starts:
        found = content.find(s)
        if found != -1 and found < best_start:
            best_start = found
            
    if best_start != 100000:
        # We found a valid start.
        new_content = content[best_start:]
        with open(filename, 'wb') as f:
            f.write(new_content)
        print(f"Cleaned {filename}, removed {best_start} bytes")
    else:
        print(f"Could not find valid start for {filename}")
