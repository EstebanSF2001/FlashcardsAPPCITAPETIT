import re

file_path = "src/App.jsx"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# Find the end of the NEW BinderView block
# We look for the closing of the BinderView component we inserted
binder_end_marker = "setShowBinderCreateDeck={setShowBinderCreateDeck}"
binder_end_idx = content.find(binder_end_marker)

if binder_end_idx == -1:
    print("Critical Error: Could not find BinderView call")
    exit(1)

# Find the `)}` after it
binder_end_idx = content.find(")}", binder_end_idx) + 2
print(f"Binder end index: {binder_end_idx}")

# Find CorrectionPopup start
popup_start_idx = content.find("<CorrectionPopup")
if popup_start_idx == -1:
    print("Error: Could not find CorrectionPopup")
    exit(1)

print(f"Popup start index: {popup_start_idx}")

# The content between them contains the garbage AND the closing div of the board.
middle_content = content[binder_end_idx:popup_start_idx]

# Find the last `</div>` in middle_content.
# This should be the closing div for layoutStyles.board
last_div_idx = middle_content.rfind("</div>")
if last_div_idx == -1:
    print("Error: Could not find closing div in middle content")
    exit(1)

# The content to keep is from last_div_idx to end.
content_to_keep = middle_content[last_div_idx:]

# Verify garbage
garbage = middle_content[:last_div_idx]
print(f"Garbage length: {len(garbage)}")
print(f"Garbage start: {repr(garbage[:50])}...")
print(f"Garbage end: ...{repr(garbage[-50:])}")

# Construct new content
new_content = content[:binder_end_idx] + "\n\n        " + content_to_keep + content[popup_start_idx:]

with open(file_path, "w", encoding="utf-8") as f:
    f.write(new_content)

print("Successfully cleaned up App.jsx")
