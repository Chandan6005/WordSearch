# Word Search (Mini Project)

This is a small Flask-based Word Search game.

What it does
- Serves a web page (`/`) with a grid of letters and a word list.
- An endpoint `/get_grid` returns a randomly-generated grid (with words placed) and the list of words to find.
- The front-end lets the player click letters to form words; found words are highlighted.

Quick start

1. Create and activate a virtual environment (Windows PowerShell):

```powershell
python -m venv .venv; .\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

2. Run the app:

```powershell
python app.py
```

3. Open http://127.0.0.1:5000/ in your browser.

Notes & upgrades made
- Words are now placed into the grid (horizontal/vertical, forward/backward) where possible.
- Grid size increased to 15 to accommodate longer words (e.g., ORNITHORHYNCHUS).
- If a word cannot be placed it will be skipped; remaining cells are filled with random letters.

Possible next upgrades
- Implement diagonal placement and smarter collision handling.
- Improve front-end selection UX (drag selection, allow backspace/undo, adjacency enforcement).
- Add unit tests for placement algorithm and basic end-to-end test for the Flask API.

If you want, I can implement diagonal placement and update the client selection UX next.
