       class SnakeGame {
            constructor() {
                // Game constants
                this.GRID_SIZE = 20;
                this.CELL_SIZE = 20;
                this.CANVAS_SIZE = this.GRID_SIZE * this.CELL_SIZE;
                this.INITIAL_SPEED = 150;
                this.SPEED_DECREASE = 8;
                this.MIN_SPEED = 60;
                this.BEST_SCORE_KEY = 'vjsnake-best-score';

                // Canvas and context
                this.canvas = document.getElementById('gameCanvas');
                this.ctx = this.canvas.getContext('2d');
                
                // Game state
                this.snake = [{ x: 10, y: 10 }];
                this.food = { x: 5, y: 5 };
                this.direction = 'RIGHT';
                this.nextTurns = [];
                this.gameRunning = false;
                this.gameOver = false;
                this.score = 0;
                this.bestScore = this.loadBestScore();
                this.isNewBest = false;
                this.speed = this.INITIAL_SPEED;
                this.gameLoop = null;

                // Touch handling
                this.touchStartX = null;
                this.touchStartY = null;

                // DOM elements
                this.scoreDisplay = document.getElementById('scoreDisplay');
                this.speedDisplay = document.getElementById('speedDisplay');
                this.bestDisplay = document.getElementById('bestDisplay');
                this.startBtn = document.getElementById('startBtn');
                this.pauseBtn = document.getElementById('pauseBtn');
                this.restartBtn = document.getElementById('restartBtn');
                this.gameOverDisplay = document.getElementById('gameOverDisplay');
                this.gameOverTitle = document.getElementById('gameOverTitle');
                this.finalScore = document.getElementById('finalScore');
                this.newBest = document.getElementById('newBest');

                this.init();
            }

            init() {
                this.setupCanvas();
                this.setupEventListeners();
                this.updateDisplay();
                this.draw();
            }

            setupCanvas() {
                // The size of the drawing. The size on the screen is set in main.css.
                this.canvas.width = this.CANVAS_SIZE;
                this.canvas.height = this.CANVAS_SIZE;
            }

            setupEventListeners() {
                // Keyboard controls
                document.addEventListener('keydown', (e) => this.handleKeyPress(e));
                
                // Touch controls
                this.canvas.addEventListener('touchstart', (e) => this.handleTouchStart(e), { passive: false });
                this.canvas.addEventListener('touchend', (e) => this.handleTouchEnd(e), { passive: false });
                
                // Button controls
                this.startBtn.addEventListener('click', () => this.startGame());
                this.pauseBtn.addEventListener('click', () => this.pauseGame());
                this.restartBtn.addEventListener('click', () => this.startGame());

                // Prevent scrolling when touching the canvas
                this.canvas.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
            }

            handleKeyPress(e) {
                // Browser shortcuts such as Alt+Left belong to the browser
                if (e.altKey || e.ctrlKey || e.metaKey) return;

                // P presses the Start or the Pause button, whichever is switched on
                if (e.key === 'p' || e.key === 'P') {
                    if (!e.repeat) (this.startBtn.disabled ? this.pauseBtn : this.startBtn).click();
                    return;
                }

                const turns = { ArrowUp: 'UP', ArrowDown: 'DOWN', ArrowLeft: 'LEFT', ArrowRight: 'RIGHT' };
                if (!this.gameRunning || !turns[e.key]) return;

                this.turn(turns[e.key]);
                e.preventDefault(); // steer the snake, do not scroll the page
            }

            // Remember a turn for the next step. Every step carries out one turn,
            // so two quick turns can never send the snake back into its own neck.
            turn(direction) {
                const opposite = { UP: 'DOWN', DOWN: 'UP', LEFT: 'RIGHT', RIGHT: 'LEFT' };
                const previous = this.nextTurns[this.nextTurns.length - 1] || this.direction;

                if (direction !== previous && direction !== opposite[previous] && this.nextTurns.length < 2) {
                    this.nextTurns.push(direction);
                }
            }

            handleTouchStart(e) {
                const touch = e.touches[0];
                this.touchStartX = touch.clientX;
                this.touchStartY = touch.clientY;
                e.preventDefault();
            }

            handleTouchEnd(e) {
                if (!this.touchStartX || !this.touchStartY || !this.gameRunning) return;

                const touch = e.changedTouches[0];
                const deltaX = touch.clientX - this.touchStartX;
                const deltaY = touch.clientY - this.touchStartY;

                // Minimum swipe distance
                const minSwipeDistance = 30;

                if (Math.abs(deltaX) > Math.abs(deltaY)) {
                    // Horizontal swipe
                    if (deltaX > minSwipeDistance) {
                        this.turn('RIGHT');
                    } else if (deltaX < -minSwipeDistance) {
                        this.turn('LEFT');
                    }
                } else {
                    // Vertical swipe
                    if (deltaY > minSwipeDistance) {
                        this.turn('DOWN');
                    } else if (deltaY < -minSwipeDistance) {
                        this.turn('UP');
                    }
                }

                this.touchStartX = null;
                this.touchStartY = null;
                e.preventDefault();
            }

            // Put the food on a free square. Without a free square there is no food.
            generateFood() {
                const freeSquares = [];
                for (let x = 0; x < this.GRID_SIZE; x++) {
                    for (let y = 0; y < this.GRID_SIZE; y++) {
                        if (!this.snake.some(segment => segment.x === x && segment.y === y)) {
                            freeSquares.push({ x, y });
                        }
                    }
                }
                return freeSquares[Math.floor(Math.random() * freeSquares.length)] || null;
            }

            draw() {
                // Clear canvas with dark background
                this.ctx.fillStyle = '#0a0a0a';
                this.ctx.fillRect(0, 0, this.CANVAS_SIZE, this.CANVAS_SIZE);

                // Draw grid
                this.ctx.strokeStyle = '#1a1a1a';
                this.ctx.lineWidth = 1;
                for (let i = 0; i <= this.GRID_SIZE; i++) {
                    this.ctx.beginPath();
                    this.ctx.moveTo(i * this.CELL_SIZE, 0);
                    this.ctx.lineTo(i * this.CELL_SIZE, this.CANVAS_SIZE);
                    this.ctx.stroke();
                    
                    this.ctx.beginPath();
                    this.ctx.moveTo(0, i * this.CELL_SIZE);
                    this.ctx.lineTo(this.CANVAS_SIZE, i * this.CELL_SIZE);
                    this.ctx.stroke();
                }

                // Draw snake
                this.snake.forEach((segment, index) => {
                    if (index === 0) {
                        // Snake head with glow effect
                        this.ctx.fillStyle = '#00ff88';
                        this.ctx.shadowColor = '#00ff88';
                        this.ctx.shadowBlur = 10;
                    } else {
                        // Snake body
                        this.ctx.fillStyle = '#00cc66';
                        this.ctx.shadowBlur = 0;
                    }
                    
                    this.ctx.fillRect(
                        segment.x * this.CELL_SIZE + 1,
                        segment.y * this.CELL_SIZE + 1,
                        this.CELL_SIZE - 2,
                        this.CELL_SIZE - 2
                    );
                });

                // Reset shadow for food
                this.ctx.shadowBlur = 0;

                // Draw food with pulsing effect
                if (this.food) {
                    this.ctx.fillStyle = '#ff4444';
                    this.ctx.shadowColor = '#ff4444';
                    this.ctx.shadowBlur = 15;
                    this.ctx.fillRect(
                        this.food.x * this.CELL_SIZE + 2,
                        this.food.y * this.CELL_SIZE + 2,
                        this.CELL_SIZE - 4,
                        this.CELL_SIZE - 4
                    );
                }
                
                // Reset shadow
                this.ctx.shadowBlur = 0;
            }

            moveSnake() {
                const head = { ...this.snake[0] };

                // Take the next turn, if one is waiting
                this.direction = this.nextTurns.shift() || this.direction;

                // Move head based on direction
                switch (this.direction) {
                    case 'UP':
                        head.y -= 1;
                        break;
                    case 'DOWN':
                        head.y += 1;
                        break;
                    case 'LEFT':
                        head.x -= 1;
                        break;
                    case 'RIGHT':
                        head.x += 1;
                        break;
                }

                // Check wall collision
                if (head.x < 0 || head.x >= this.GRID_SIZE || head.y < 0 || head.y >= this.GRID_SIZE) {
                    this.endGame();
                    return;
                }

                // Check self collision
                if (this.snake.some(segment => segment.x === head.x && segment.y === head.y)) {
                    this.endGame();
                    return;
                }

                this.snake.unshift(head);

                // Check food collision
                if (head.x === this.food.x && head.y === this.food.y) {
                    this.score++;
                    this.updateBestScore();
                    this.food = this.generateFood();
                    this.speed = Math.max(this.MIN_SPEED, this.speed - this.SPEED_DECREASE);
                    this.updateDisplay();

                    if (!this.food) {
                        this.endGame('You win! The board is full.');
                        return;
                    }
                    
                    // Go on with the new speed
                    this.startTimer();
                } else {
                    this.snake.pop();
                }
            }

            gameStep() {
                this.moveSnake();
                this.draw();
            }

            // The best score is kept in the browser
            loadBestScore() {
                try {
                    return Math.max(0, parseInt(localStorage.getItem(this.BEST_SCORE_KEY), 10) || 0);
                } catch (error) {
                    return 0; // this browser keeps nothing
                }
            }

            updateBestScore() {
                // A second tab may have saved a better score in the meantime
                this.bestScore = Math.max(this.bestScore, this.loadBestScore());
                if (this.score <= this.bestScore) return;

                this.bestScore = this.score;
                this.isNewBest = true;
                try {
                    localStorage.setItem(this.BEST_SCORE_KEY, String(this.score));
                } catch (error) {
                    // This browser keeps nothing: the best score counts for this visit
                }
            }

            // The only place that starts the timer. It stops the old one first,
            // so two timers can never move the snake at the same time.
            startTimer() {
                this.stopTimer();
                this.gameLoop = setInterval(() => this.gameStep(), this.speed);
            }

            stopTimer() {
                clearInterval(this.gameLoop);
                this.gameLoop = null;
            }

            startGame() {
                this.snake = [{ x: 10, y: 10 }];
                this.food = this.generateFood();
                this.direction = 'RIGHT';
                this.nextTurns = [];
                this.score = 0;
                this.bestScore = Math.max(this.bestScore, this.loadBestScore());
                this.isNewBest = false;
                this.speed = this.INITIAL_SPEED;
                this.gameOver = false;
                this.gameRunning = true;

                this.updateDisplay();
                this.updateButtons();
                this.gameOverDisplay.style.display = 'none';

                this.startTimer();
                this.draw();
                this.canvas.scrollIntoView({ block: 'nearest' });
            }

            pauseGame() {
                if (this.gameRunning) {
                    this.gameRunning = false;
                    this.stopTimer();
                    this.pauseBtn.textContent = 'Resume';
                } else {
                    this.gameRunning = true;
                    this.startTimer();
                    this.pauseBtn.textContent = 'Pause';
                }
            }

            endGame(title = 'Game Over!') {
                this.gameRunning = false;
                this.gameOver = true;
                this.stopTimer();
                
                this.gameOverTitle.textContent = title;
                this.finalScore.textContent = `Final Score: ${this.score}`;
                this.newBest.style.display = this.isNewBest ? 'block' : 'none';
                this.gameOverDisplay.style.display = 'block';
                this.gameOverDisplay.scrollIntoView({ block: 'nearest' });
                this.updateButtons();
            }

            updateDisplay() {
                this.scoreDisplay.textContent = `Score: ${this.score}`;
                const speedLevel = Math.round((this.INITIAL_SPEED - this.speed) / this.SPEED_DECREASE + 1);
                this.speedDisplay.textContent = `Speed: ${speedLevel}`;
                this.bestDisplay.textContent = `Best: ${this.bestScore}`;
            }

            updateButtons() {
                if (this.gameRunning) {
                    this.startBtn.disabled = true;
                    this.pauseBtn.disabled = false;
                    this.pauseBtn.textContent = 'Pause';
                    this.restartBtn.disabled = false;
                } else if (this.gameOver) {
                    this.startBtn.disabled = false;
                    this.startBtn.textContent = 'Play Again';
                    this.pauseBtn.disabled = true;
                    this.restartBtn.disabled = false;
                } else {
                    this.startBtn.disabled = false;
                    this.startBtn.textContent = 'Start Game';
                    this.pauseBtn.disabled = true;
                    this.pauseBtn.textContent = 'Pause';
                    this.restartBtn.disabled = true;
                }
            }
        }

        // Initialize the game when the page loads
        window.addEventListener('DOMContentLoaded', () => {
            new SnakeGame();
        });