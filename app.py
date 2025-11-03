from flask import Flask, render_template, jsonify
import random
import string

app = Flask(__name__)

WORDS = ["CAT", "DOG", "BEE", "ELEPHANT", "GIRAFFE",
         "CROCODILE", "HIPPOPOTAMUS", "ORNITHORHYNCHUS", "RHINOCEROS"]
GRID_SIZE = 15


def create_grid():
    """Create a GRID_SIZE x GRID_SIZE grid and place words from WORDS.

    Words are placed horizontally or vertically (forward/backward) when possible.
    If a word cannot be placed after many attempts it will be skipped. Remaining
    empty cells are filled with random uppercase letters.
    """
    # Start with empty grid (None indicates empty)
    grid = [[None for _ in range(GRID_SIZE)] for _ in range(GRID_SIZE)]

    # Allow horizontal, vertical and diagonal placements
    directions = [
        (0, 1),   # right
        (0, -1),  # left
        (1, 0),   # down
        (-1, 0),  # up
        (1, 1),   # down-right
        (1, -1),  # down-left
        (-1, 1),  # up-right
        (-1, -1),  # up-left
    ]

    # Shuffle words so placement varies
    words = WORDS[:]
    random.shuffle(words)

    for word in words:
        w = word.upper()
        if len(w) > GRID_SIZE:
            # can't fit this word in the grid — skip placement
            continue

        placed = False
        attempts = 0
        while not placed and attempts < 200:
            attempts += 1
            dir_r, dir_c = random.choice(directions)
            # pick a random start cell (we'll check bounds while testing placement)
            row = random.randrange(0, GRID_SIZE)
            col = random.randrange(0, GRID_SIZE)

            # check if the word can be placed here (no conflicting letters and within bounds)
            conflict = False
            r, c = row, col
            for ch in w:
                if not (0 <= r < GRID_SIZE and 0 <= c < GRID_SIZE):
                    conflict = True
                    break
                cell = grid[r][c]
                if cell is not None and cell != ch:
                    conflict = True
                    break
                r += dir_r
                c += dir_c

            if conflict:
                continue

            # place the word
            r, c = row, col
            for ch in w:
                grid[r][c] = ch
                r += dir_r
                c += dir_c

            placed = True

    # Fill empty cells with random letters
    for r in range(GRID_SIZE):
        for c in range(GRID_SIZE):
            if grid[r][c] is None:
                grid[r][c] = random.choice(string.ascii_uppercase)

    return grid


@app.route('/')
def index():
    return render_template('index.html')


@app.route('/get_grid')
def get_grid():
    grid = create_grid()
    return jsonify(grid=grid, words=WORDS)  # Send both grid and word list


if __name__ == '__main__':
    app.run(debug=True)
