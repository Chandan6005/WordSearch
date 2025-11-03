document.addEventListener('DOMContentLoaded', () => {
    const startGameButton = document.getElementById('startGame');
    const undoButton = document.getElementById('undoBtn');
    const resetButton = document.getElementById('resetBtn');
    const gridElement = document.getElementById('grid');
    const wordListElement = document.getElementById('wordList');
    const foundCountEl = document.getElementById('foundCount');

    let selectedCells = [];  // ordered array of selected cells DOM nodes
    let selectionHistory = []; // history of additions {cell, at: 'start'|'end'} for undo
    let currentWord = '';    // current assembled word
    let wordsToFind = [];    // Stores the list of words to find
    let selectionDirection = null; // {dr, dc} once second cell is selected
    let isDragging = false;

    startGameButton.addEventListener('click', startGame);
    undoButton.addEventListener('click', undo);
    resetButton.addEventListener('click', clearSelection);

    // wire up drag selection once
    gridElement.addEventListener('mousedown', (e) => {
        if (e.target && e.target.classList.contains('grid-cell')) {
            isDragging = true;
            selectCell(e.target);
        }
    });
    gridElement.addEventListener('mouseover', (e) => {
        if (isDragging && e.target && e.target.classList.contains('grid-cell')) {
            selectCell(e.target);
        }
    });
    document.addEventListener('mouseup', () => { isDragging = false; });

    function startGame() {
        fetch('/get_grid')
            .then(response => response.json())
            .then(data => {
                // Display the grid
                gridElement.innerHTML = '';
                const grid = data.grid;
                wordsToFind = data.words; // Update words to find list
                grid.forEach((row, rowIndex) => {
                    row.forEach((letter, colIndex) => {
                        const cell = document.createElement('div');
                        cell.classList.add('grid-cell');
                        cell.textContent = letter;
                        cell.dataset.row = rowIndex;
                        cell.dataset.col = colIndex;
                        cell.addEventListener('click', () => selectCell(cell));
                        gridElement.appendChild(cell);
                    });
                });

                // Get CSS cell size from root variable, fallback to 40px
                const cssCell = getComputedStyle(document.documentElement).getPropertyValue('--cell-size') || '40px';
                const cellSize = cssCell.trim();
                // Make grid columns match the returned grid size and fixed cell size
                gridElement.style.gridTemplateColumns = `repeat(${grid.length}, ${cellSize})`;
                gridElement.style.gridAutoRows = cellSize;

                // Display the word list
                wordListElement.innerHTML = '';
                wordsToFind.forEach(word => {
                    const wordItem = document.createElement('li');
                    wordItem.textContent = word;
                    wordListElement.appendChild(wordItem);
                });
                // reset selection and found count for a fresh game
                clearSelection();
                foundCountEl.textContent = 'Found: 0';
            })
            .catch(error => console.error('Error fetching grid:', error));
    }

    function selectCell(cell, options = {fromDrag:false}) {
        // ignore already found cells
        if (cell.classList.contains('found')) return;

        // Prevent selecting the same cell twice
        if (cell.classList.contains('selected')) return;

        const row = parseInt(cell.dataset.row, 10);
        const col = parseInt(cell.dataset.col, 10);

        // helper to compute direction between two cells
        const dirBetween = (a, b) => {
            const ar = parseInt(a.dataset.row, 10), ac = parseInt(a.dataset.col, 10);
            const br = parseInt(b.dataset.row, 10), bc = parseInt(b.dataset.col, 10);
            return { dr: br - ar, dc: bc - ac };
        };

        // If no selection yet, pick as start
        if (selectedCells.length === 0) {
            cell.classList.add('selected');
            selectedCells.push(cell);
            selectionHistory.push({cell: cell, at: 'end'});
            updateCurrentWordFromSelection();
            selectionDirection = null;
            return;
        }

        const first = selectedCells[0];
        const last = selectedCells[selectedCells.length - 1];

        // Compute adjacency to first and last
        const adjToLast = Math.max(Math.abs(row - parseInt(last.dataset.row, 10)), Math.abs(col - parseInt(last.dataset.col, 10))) === 1;
        const adjToFirst = Math.max(Math.abs(row - parseInt(first.dataset.row, 10)), Math.abs(col - parseInt(first.dataset.col, 10))) === 1;

        // Prefer extending at the end
        if (adjToLast) {
            const d = { dr: row - parseInt(last.dataset.row, 10), dc: col - parseInt(last.dataset.col, 10) };
            if (selectedCells.length === 1) {
                selectionDirection = d;
            } else if (selectionDirection) {
                if (d.dr !== selectionDirection.dr || d.dc !== selectionDirection.dc) {
                    flashInvalid(cell); return;
                }
            }
            cell.classList.add('selected');
            selectedCells.push(cell);
            selectionHistory.push({cell: cell, at: 'end'});
            updateCurrentWordFromSelection();
            checkForMatch();
            return;
        }

        // If not adjacent to last, check if adjacent to first (to allow extending at start)
        if (adjToFirst) {
            const d = { dr: parseInt(first.dataset.row, 10) - row, dc: parseInt(first.dataset.col, 10) - col };
            // when adding to start, the new direction should be the reverse of existing or set if single
            if (selectedCells.length === 1) {
                // direction from new first to old first
                selectionDirection = { dr: parseInt(first.dataset.row, 10) - row, dc: parseInt(first.dataset.col, 10) - col };
            } else if (selectionDirection) {
                // require that the direction from new-first to old-first equals selectionDirection
                if (d.dr !== selectionDirection.dr || d.dc !== selectionDirection.dc) {
                    flashInvalid(cell); return;
                }
            }
            // add to front
            cell.classList.add('selected');
            selectedCells.unshift(cell);
            selectionHistory.push({cell: cell, at: 'start'});
            updateCurrentWordFromSelection();
            checkForMatch();
            return;
        }

        // otherwise invalid selection
        flashInvalid(cell);
    }

    function flashInvalid(cell) {
        cell.classList.add('invalid');
        setTimeout(() => cell.classList.remove('invalid'), 200);
    }

    function updateCurrentWordFromSelection(){
        currentWord = selectedCells.map(c => c.textContent).join('');
    }

    function checkForMatch(){
        if (!currentWord) return;
        const rev = currentWord.split('').reverse().join('');
        const upperWords = wordsToFind.map(w => w.toUpperCase());
        const idx = upperWords.indexOf(currentWord.toUpperCase());
        const idxRev = upperWords.indexOf(rev.toUpperCase());
        if (idx !== -1 || idxRev !== -1) {
            const matched = (idx !== -1) ? upperWords[idx] : upperWords[idxRev];
            markWordAsFound(matched);
            clearSelection();
        }
    }

    function markWordAsFound(word) {
        // Highlight the word in the grid and mark it as found in the word list
        selectedCells.forEach(cell => cell.classList.add('found'));
        const wordItem = Array.from(wordListElement.children).find(item => item.textContent.toUpperCase() === word.toUpperCase());
        if (wordItem) wordItem.classList.add('found');
        // Update found count
        const found = document.querySelectorAll('#wordList li.found').length;
        foundCountEl.textContent = `Found: ${found}`;
    }

    function clearSelection() {
        // Remove 'selected' class from cells and reset variables
        selectedCells.forEach(cell => cell.classList.remove('selected'));
        selectedCells = [];
        selectionHistory = [];
        currentWord = '';
        selectionDirection = null;
    }

    function undo(){
        if (selectionHistory.length === 0) return;
        const last = selectionHistory.pop();
        if (last.at === 'end'){
            const removed = selectedCells.pop();
            if (removed) removed.classList.remove('selected');
        } else {
            const removed = selectedCells.shift();
            if (removed) removed.classList.remove('selected');
        }
        updateCurrentWordFromSelection();
        // recompute direction
        if (selectedCells.length < 2) selectionDirection = null;
        else {
            const a = selectedCells[0], b = selectedCells[1];
            selectionDirection = { dr: parseInt(b.dataset.row,10) - parseInt(a.dataset.row,10), dc: parseInt(b.dataset.col,10) - parseInt(a.dataset.col,10) };
        }
    }
});
