// Tests for the rules of the game. Run them in the main folder with: node --test
// They need nothing but Node.js: the page, its buttons and the clock are small stand-ins.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const code = fs.readFileSync(path.join(__dirname, '..', 'snake.js'), 'utf8');

function fakeElement() {
    const listeners = {};
    return {
        style: {},
        textContent: '',
        disabled: false,
        addEventListener(type, listener) { (listeners[type] ||= []).push(listener); },
        send(type, event = {}) { (listeners[type] || []).forEach((listener) => listener(event)); },
        // Like in a browser, a button that is switched off does nothing
        click() { if (!this.disabled) this.send('click'); },
        getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }),
        scrollIntoView() {},
    };
}

// "saved" stands for what the browser keeps between two visits
function openPage(saved = {}) {
    const elements = {};
    const element = (id) => (elements[id] ||= fakeElement());
    const document = { ...fakeElement(), getElementById: element };
    const window = fakeElement();

    // The clock stands still until a test calls step()
    const timers = new Map();
    const waiting = [];
    let lastTimer = 0;

    const page = vm.createContext({
        document,
        window,
        localStorage: {
            getItem: (key) => (key in saved ? saved[key] : null),
            setItem(key, value) { saved[key] = String(value); },
        },
        setInterval(run) { timers.set(++lastTimer, run); return lastTimer; },
        clearInterval(id) { timers.delete(id); },
        setTimeout(run) { waiting.push(run); },
    });
    vm.runInContext(`${code}\nthis.game = new SnakeGame();`, page);

    return {
        game: page.game,
        timers,
        text: (id) => element(id).textContent,
        isShown: (id) => element(id).style.display === 'block',
        click: (id) => element(id).click(),
        press(key, more = {}) {
            let taken = false;
            document.send('keydown', { key, preventDefault() { taken = true; }, ...more });
            return taken;
        },
        swipe(x, y) {
            const board = element('gameCanvas');
            const event = { preventDefault() {} };
            board.send('touchstart', { ...event, touches: [{ clientX: 100, clientY: 100 }] });
            board.send('touchend', { ...event, changedTouches: [{ clientX: 100 + x, clientY: 100 + y }] });
        },
        // Every timer that runs fires once: with one timer the snake moves one square
        step(times = 1) {
            for (let i = 0; i < times; i++) {
                waiting.splice(0).forEach((run) => run());
                [...timers.values()].forEach((run) => run());
            }
        },
        eat(times) {
            for (let i = 0; i < times; i++) {
                page.game.snake = [{ x: 10, y: 10 }];
                page.game.food = { x: 11, y: 10 };
                page.game.direction = 'RIGHT';
                [...timers.values()].forEach((run) => run());
            }
        },
        hitTheWall() {
            page.game.snake = [{ x: 19, y: 10 }];
            page.game.direction = 'RIGHT';
            [...timers.values()].forEach((run) => run());
        },
        // Put the snake on the board: the first square is the head
        place(...squares) {
            page.game.snake = squares.map(([x, y]) => ({ x, y }));
            page.game.food = { x: 19, y: 19 };
        },
        head: () => [page.game.snake[0].x, page.game.snake[0].y],
    };
}

test('two quick turns are both carried out and do not end the game', () => {
    const page = openPage();
    page.click('startBtn');
    page.place([10, 10], [9, 10], [8, 10]);

    page.press('ArrowUp');
    page.press('ArrowLeft');
    page.step(2);

    assert.equal(page.game.gameOver, false);
    assert.deepEqual(page.head(), [9, 9]);
});

test('two quick swipes are both carried out and do not end the game', () => {
    const page = openPage();
    page.click('startBtn');
    page.place([10, 10], [9, 10], [8, 10]);

    page.swipe(0, 80);
    page.swipe(-80, 0);
    page.step(2);

    assert.equal(page.game.gameOver, false);
    assert.deepEqual(page.head(), [9, 11]);
});

test('a quick turn back saves the snake from the wall', () => {
    const page = openPage();
    page.click('startBtn');
    page.place([10, 0], [9, 0], [8, 0]);

    page.press('ArrowDown');
    page.press('ArrowLeft');
    page.step(3);

    assert.equal(page.game.gameOver, false);
    assert.deepEqual(page.head(), [8, 1]);
});

test('the snake cannot turn straight back', () => {
    const page = openPage();
    page.click('startBtn');
    page.place([10, 10], [9, 10], [8, 10]);

    page.press('ArrowLeft');
    page.step();

    assert.deepEqual(page.head(), [11, 10]);
});

test('only one timer runs, however often and fast Restart is clicked', () => {
    const page = openPage();
    page.click('startBtn');
    page.click('restartBtn');
    page.click('restartBtn');
    page.click('restartBtn');
    page.step();
    assert.equal(page.timers.size, 1);

    page.click('pauseBtn');
    assert.equal(page.timers.size, 0);
    page.click('pauseBtn');
    assert.equal(page.timers.size, 1);

    page.place([19, 10]);
    page.step();
    assert.equal(page.game.gameOver, true);
    assert.equal(page.timers.size, 0);
});

test('only the arrow keys are taken from the browser, and only during a game', () => {
    const page = openPage();
    assert.equal(page.press('ArrowDown'), false);

    page.click('startBtn');
    for (const key of ['F5', 'Tab', 'Enter', ' ', 'Escape', 'PageDown', 'r']) {
        assert.equal(page.press(key), false, key);
    }
    assert.equal(page.press('ArrowLeft', { altKey: true }), false);
    assert.equal(page.press('ArrowLeft', { metaKey: true }), false);
    for (const key of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) {
        assert.equal(page.press(key), true, key);
    }

    page.click('pauseBtn');
    assert.equal(page.press('ArrowDown'), false);
});

test('P starts the game, pauses it, resumes it and starts the next one', () => {
    const page = openPage();
    page.press('p');
    page.place([10, 10]);
    page.step();
    assert.deepEqual(page.head(), [11, 10]);

    page.press('p');
    page.step();
    assert.deepEqual(page.head(), [11, 10]);
    page.press('p', { repeat: true }); // the key is held down
    page.press('p', { ctrlKey: true }); // Ctrl+P prints
    page.step();
    assert.deepEqual(page.head(), [11, 10]);

    page.press('P');
    page.step();
    assert.deepEqual(page.head(), [12, 10]);

    page.hitTheWall();
    assert.equal(page.game.gameOver, true);
    page.press('p');
    assert.equal(page.game.gameOver, false);
    assert.equal(page.timers.size, 1);
});

test('eating makes the snake longer and faster, still with one timer', () => {
    const page = openPage();
    page.click('startBtn');
    page.place([10, 10]);
    page.game.food = { x: 11, y: 10 };
    const speed = page.game.speed;

    page.step();

    assert.equal(page.game.snake.length, 2);
    assert.equal(page.text('scoreDisplay'), 'Score: 1');
    assert.ok(page.game.speed < speed);
    assert.equal(page.timers.size, 1);
});

test('the best score is still there after a new visit', () => {
    const saved = {};
    const first = openPage(saved);
    first.click('startBtn');
    first.eat(3);
    assert.equal(first.text('bestDisplay'), 'Best: 3');
    first.hitTheWall();
    assert.equal(first.isShown('newBest'), true);

    const second = openPage(saved);
    assert.equal(second.text('bestDisplay'), 'Best: 3');
    second.click('startBtn');
    second.eat(2);
    second.hitTheWall();
    assert.equal(second.text('bestDisplay'), 'Best: 3');
    assert.equal(second.isShown('newBest'), false);
});

test('a lower score in a second tab does not count as the best score', () => {
    const saved = {};
    const [good, bad] = [openPage(saved), openPage(saved)];
    good.click('startBtn');
    bad.click('startBtn');
    good.eat(5);
    bad.eat(2);
    bad.hitTheWall();

    assert.equal(bad.text('bestDisplay'), 'Best: 5');
    assert.equal(bad.isShown('newBest'), false);
    assert.equal(openPage(saved).text('bestDisplay'), 'Best: 5');
});

test('the game also works in a browser that keeps nothing, or nonsense', () => {
    const blocked = new Proxy({}, { get() { throw new Error('blocked'); }, has() { throw new Error('blocked'); }, set() { throw new Error('blocked'); } });
    const page = openPage(blocked);
    page.click('startBtn');
    page.eat(2);
    assert.equal(page.text('bestDisplay'), 'Best: 2');

    const nonsense = openPage(new Proxy({}, { get: () => 'abc', has: () => true }));
    assert.equal(nonsense.text('bestDisplay'), 'Best: 0');
});

test('a snake that fills the whole board wins', () => {
    const page = openPage();
    page.click('startBtn');

    // Every square but one, row by row, with the head next to the free square
    const squares = [];
    for (let y = 0; y < 20; y++) {
        for (let x = 0; x < 20; x++) squares.push([x, y]);
    }
    const free = squares.pop();
    page.place(...squares.reverse());
    page.game.food = { x: free[0], y: free[1] };
    page.step();

    assert.equal(page.game.snake.length, 400);
    assert.equal(page.game.gameRunning, false);
    assert.equal(page.timers.size, 0);
    assert.match(page.text('gameOverTitle'), /win/);

    // The next game that ends in a wall says so again
    page.click('startBtn');
    page.hitTheWall();
    assert.equal(page.text('gameOverTitle'), 'Game Over!');
});

test('food always lands on a free square', () => {
    const page = openPage();
    page.click('startBtn');
    const free = [[3, 4], [17, 0]];
    const squares = [];
    for (let y = 0; y < 20; y++) {
        for (let x = 0; x < 20; x++) {
            if (!free.some(([a, b]) => a === x && b === y)) squares.push([x, y]);
        }
    }
    page.place(...squares);

    const found = new Set();
    for (let i = 0; i < 60; i++) {
        const food = page.game.generateFood();
        found.add(`${food.x},${food.y}`);
    }
    assert.deepEqual([...found].sort(), ['17,0', '3,4']);
});

test('walls and the own body end the game', () => {
    const wall = openPage();
    wall.click('startBtn');
    wall.place([19, 10]);
    wall.step();
    assert.equal(wall.game.gameOver, true);

    const body = openPage();
    body.click('startBtn');
    body.place([10, 10], [9, 10], [9, 9], [10, 9], [11, 9], [12, 9]);
    body.press('ArrowUp');
    body.step();
    assert.equal(body.game.gameOver, true);
});
