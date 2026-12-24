# Snake Game

The classic Snake game for the browser, written in plain HTML, CSS and JavaScript.

**Play it here: https://mjakamwise.github.io/VJSnake-Game/**

Steer the snake to the red squares. Each one makes it longer and, up to speed 12, faster. The game ends when the snake hits a wall or its own body. Your best score is kept in your browser.

## Controls

| Key or gesture | What it does |
| --- | --- |
| Arrow keys | Steer |
| P | Start, pause and resume |
| Swipe on the board | Steer on a phone or tablet |

## Run it on your computer

There is nothing to install and nothing to build. Download the files and open `index.html` in a browser.

## Change it

| File | What is in it |
| --- | --- |
| `index.html` | The page |
| `main.css` | Colours and sizes |
| `snake.js` | The game |
| `tests/snake.test.js` | Tests of the rules |

Run the tests with `node --test` in the main folder. They need Node.js (tested with version 22) and nothing else.

GitHub Pages shows the files of the `main` branch as they are. A change on `main` is online a few minutes later.
