let canvas = document.getElementById("game");
if (!canvas) {
    // Create canvas dynamically when it's not present in the HTML
    canvas = document.createElement("canvas");
    canvas.id = "game";
    document.body.appendChild(canvas);
}
const ctx = canvas.getContext("2d");

const BASE_WIDTH = 800;
const BASE_HEIGHT = 400;
const BASE_PADDLE_WIDTH = 10;
const BASE_PADDLE_HEIGHT = 80;
const BASE_BALL_SIZE = 10;
const BASE_PADDLE_SPEED = 6;
const BASE_AI_SPEED = 4.5;
const BASE_BALL_SPEED = 5;

let WIDTH = BASE_WIDTH;
let HEIGHT = BASE_HEIGHT;
let PADDLE_WIDTH = BASE_PADDLE_WIDTH;
let PADDLE_HEIGHT = BASE_PADDLE_HEIGHT;
let BALL_SIZE = BASE_BALL_SIZE;
let PADDLE_SPEED = BASE_PADDLE_SPEED;
let AI_SPEED = BASE_AI_SPEED;
let BALL_SPEED = BASE_BALL_SPEED;

const player = {
    x: BASE_PADDLE_WIDTH,
    y: HEIGHT / 2 - PADDLE_HEIGHT / 2,
    width: PADDLE_WIDTH,
    height: PADDLE_HEIGHT,
    dy: 0,
};

const ai = {
    x: WIDTH - PADDLE_WIDTH - 10,
    y: HEIGHT / 2 - PADDLE_HEIGHT / 2,
    width: PADDLE_WIDTH,
    height: PADDLE_HEIGHT,
};

const ball = {
    x: WIDTH / 2 - BALL_SIZE / 2,
    y: HEIGHT / 2 - BALL_SIZE / 2,
    size: BALL_SIZE,
    vx: BALL_SPEED,
    vy: BALL_SPEED,
};

const score = {
    player: 0,
    ai: 0,
};

const gameState = {
    menu: "menu",
    playing: "playing",
    options: "options",
};

let currentState = gameState.menu;
const menuOptions = ["Single Player", "Two Players", "Options"];
const optionsItems = ["Show instructions", "Win score", "Back"];
let selectedMenuIndex = 0;
let selectedOptionsIndex = 0;
let gameMode = "single";
let showInstructions = true;
let winScore = 7;
let paused = false;
let confirmExit = false;
let gameOver = false;
let winner = "";

const keys = {
    w: false,
    s: false,
    ArrowUp: false,
    ArrowDown: false,
};

function resizeCanvas() {
    const maxWidth = window.innerWidth * 0.95;
    const maxHeight = window.innerHeight * 0.9;
    const aspect = BASE_WIDTH / BASE_HEIGHT;
    let targetWidth = BASE_WIDTH;
    let targetHeight = BASE_HEIGHT;

    if (maxWidth / maxHeight > aspect) {
        targetHeight = Math.min(maxHeight, BASE_HEIGHT);
        targetWidth = targetHeight * aspect;
    } else {
        targetWidth = Math.min(maxWidth, BASE_WIDTH);
        targetHeight = targetWidth / aspect;
    }

    const dpr = window.devicePixelRatio || 1;
    canvas.style.width = `${targetWidth}px`;
    canvas.style.height = `${targetHeight}px`;
    canvas.width = Math.floor(targetWidth * dpr);
    canvas.height = Math.floor(targetHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    WIDTH = targetWidth;
    HEIGHT = targetHeight;
    const scale = WIDTH / BASE_WIDTH;
    PADDLE_WIDTH = BASE_PADDLE_WIDTH * scale;
    PADDLE_HEIGHT = BASE_PADDLE_HEIGHT * scale;
    BALL_SIZE = BASE_BALL_SIZE * scale;
    PADDLE_SPEED = BASE_PADDLE_SPEED * scale;
    AI_SPEED = BASE_AI_SPEED * scale;
    BALL_SPEED = BASE_BALL_SPEED * scale;
    resetPositions();
}

function resetPositions() {
    const margin = 10 * (WIDTH / BASE_WIDTH);
    player.width = PADDLE_WIDTH;
    player.height = PADDLE_HEIGHT;
    player.x = margin;
    player.y = HEIGHT / 2 - PADDLE_HEIGHT / 2;

    ai.width = PADDLE_WIDTH;
    ai.height = PADDLE_HEIGHT;
    ai.x = WIDTH - PADDLE_WIDTH - margin;
    ai.y = HEIGHT / 2 - PADDLE_HEIGHT / 2;

    ball.size = BALL_SIZE;
    ball.x = WIDTH / 2 - BALL_SIZE / 2;
    ball.y = HEIGHT / 2 - BALL_SIZE / 2;
}

function resetBall(direction = 1) {
    ball.x = WIDTH / 2 - ball.size / 2;
    ball.y = HEIGHT / 2 - ball.size / 2;
    ball.vx = BALL_SPEED * direction;
    ball.vy = BALL_SPEED * (Math.random() > 0.5 ? 1 : -1);
}

function drawRect(x, y, width, height, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
}

function drawCircle(x, y, radius, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
}

function drawNet() {
    const segmentHeight = Math.max(HEIGHT * 0.05, 16);
    const gap = Math.max(HEIGHT * 0.03, 10);
    for (let y = 0; y < HEIGHT; y += segmentHeight + gap) {
        drawRect(WIDTH / 2 - 1, y, 2, segmentHeight, "white");
    }
}

function drawScore() {
    ctx.fillStyle = "white";
    ctx.font = `${Math.max(24, Math.round(32 * WIDTH / BASE_WIDTH))}px Arial`;
    ctx.textAlign = "center";
    ctx.fillText(score.player, WIDTH / 4, 40);
    ctx.fillText(score.ai, (WIDTH / 4) * 3, 40);
    if (!showInstructions) {
        return;
    }
    ctx.font = `${Math.max(14, Math.round(18 * WIDTH / BASE_WIDTH))}px Arial`;
    ctx.fillText("W/S to move", WIDTH / 4, HEIGHT - 20);
    ctx.fillText(gameMode === "multi" ? "Up/Down arrows" : "AI opponent", (WIDTH / 4) * 3, HEIGHT - 20);
}

function getMousePos(event) {
    const rect = canvas.getBoundingClientRect();
    return {
        x: (event.clientX - rect.left) * (canvas.width / rect.width),
        y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
}

function getMenuOptionAt(x, y) {
    const optionWidth = WIDTH * 0.325;
    const optionHeight = HEIGHT * 0.105;
    const optionX = WIDTH / 2 - optionWidth / 2;
    const startY = HEIGHT / 2 - optionHeight;

    for (let index = 0; index < menuOptions.length; index++) {
        const optionY = startY + index * (optionHeight + 20);
        if (x >= optionX && x <= optionX + optionWidth && y >= optionY && y <= optionY + optionHeight) {
            return index;
        }
    }
    return null;
}

function getOptionsItemAt(x, y) {
    const itemWidth = WIDTH * 0.4;
    const itemHeight = HEIGHT * 0.105;
    const itemX = WIDTH / 2 - itemWidth / 2;
    const startY = HEIGHT / 2 - itemHeight;

    for (let index = 0; index < optionsItems.length; index++) {
        const itemY = startY + index * (itemHeight + 18);
        if (x >= itemX && x <= itemX + itemWidth && y >= itemY && y <= itemY + itemHeight) {
            return index;
        }
    }
    return null;
}

function drawMenu() {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    drawRect(0, 0, WIDTH, HEIGHT, "black");
    ctx.fillStyle = "white";
    ctx.font = `${Math.max(32, Math.round(48 * WIDTH / BASE_WIDTH))}px Arial`;
    ctx.textAlign = "center";
    ctx.fillText("PONG GAME", WIDTH / 2, HEIGHT / 3);

    const buttonWidth = WIDTH * 0.325;
    const buttonHeight = HEIGHT * 0.105;
    const buttonX = WIDTH / 2 - buttonWidth / 2;
    const startY = HEIGHT / 2 - buttonHeight;

    menuOptions.forEach((option, index) => {
        const buttonY = startY + index * (buttonHeight + 20);
        ctx.fillStyle = index === selectedMenuIndex ? "#00ff00" : "white";
        drawRect(buttonX, buttonY, buttonWidth, buttonHeight, index === selectedMenuIndex ? "#00ff00" : "white");
        ctx.fillStyle = "black";
        ctx.font = `${Math.max(16, Math.round(20 * WIDTH / BASE_WIDTH))}px Arial`;
        ctx.fillText(option, WIDTH / 2, buttonY + buttonHeight / 2 + 7);
    });
}

function drawOptionsMenu() {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    drawRect(0, 0, WIDTH, HEIGHT, "black");
    ctx.fillStyle = "white";
    ctx.font = `${Math.max(28, Math.round(42 * WIDTH / BASE_WIDTH))}px Arial`;
    ctx.textAlign = "center";
    ctx.fillText("OPTIONS", WIDTH / 2, HEIGHT / 4);

    const buttonWidth = WIDTH * 0.4;
    const buttonHeight = HEIGHT * 0.105;
    const buttonX = WIDTH / 2 - buttonWidth / 2;
    const startY = HEIGHT / 2 - buttonHeight;

    optionsItems.forEach((option, index) => {
        const buttonY = startY + index * (buttonHeight + 18);
        const isSelected = index === selectedOptionsIndex;
        const text = index === 0 ? `${option}: ${showInstructions ? "ON" : "OFF"}` : index === 1 ? `${option}: ${winScore}` : option;
        ctx.fillStyle = isSelected ? "#00ff00" : "white";
        drawRect(buttonX, buttonY, buttonWidth, buttonHeight, isSelected ? "#00ff00" : "white");
        ctx.fillStyle = "black";
        ctx.font = `${Math.max(16, Math.round(20 * WIDTH / BASE_WIDTH))}px Arial`;
        ctx.fillText(text, WIDTH / 2, buttonY + buttonHeight / 2 + 7);
    });
}

function draw() {
    if (currentState === gameState.menu) {
        drawMenu();
        return;
    }

    if (currentState === gameState.options) {
        drawOptionsMenu();
        return;
    }

    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    drawRect(0, 0, WIDTH, HEIGHT, "black");
    drawNet();
    drawRect(player.x, player.y, player.width, player.height, "white");
    drawRect(ai.x, ai.y, ai.width, ai.height, "white");
    drawRect(ball.x, ball.y, ball.size, ball.size, "white");
    drawScore();
}

function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

function updatePlayer() {
    if (keys.w) {
        player.y -= PADDLE_SPEED;
    } else if (keys.s) {
        player.y += PADDLE_SPEED;
    }
    player.y = clamp(player.y, 0, HEIGHT - player.height);
}

function updateRightPaddle() {
    if (gameMode === "single") {
        if (ai.y + ai.height / 2 < ball.y + ball.size / 2 - 6) {
            ai.y += AI_SPEED;
        } else if (ai.y + ai.height / 2 > ball.y + ball.size / 2 + 6) {
            ai.y -= AI_SPEED;
        }
    } else {
        if (keys.ArrowUp) {
            ai.y -= PADDLE_SPEED;
        }
        if (keys.ArrowDown) {
            ai.y += PADDLE_SPEED;
        }
    }
    ai.y = clamp(ai.y, 0, HEIGHT - ai.height);
}

function checkCollision(rect, ball) {
    return (
        ball.x < rect.x + rect.width &&
        ball.x + ball.size > rect.x &&
        ball.y < rect.y + rect.height &&
        ball.y + ball.size > rect.y
    );
}

function updateBall() {
    ball.x += ball.vx;
    ball.y += ball.vy;

    if (ball.y <= 0 || ball.y + ball.size >= HEIGHT) {
        ball.vy *= -1;
    }

    if (checkCollision(player, ball)) {
        ball.vx = Math.abs(ball.vx);
        const delta = ball.y + ball.size / 2 - (player.y + player.height / 2);
        ball.vy = delta * 0.25;
    }

    if (checkCollision(ai, ball)) {
        ball.vx = -Math.abs(ball.vx);
        const delta = ball.y + ball.size / 2 - (ai.y + ai.height / 2);
        ball.vy = delta * 0.25;
    }

    if (ball.x < 0) {
        score.ai += 1;
        resetBall(1);
    }

    if (ball.x + ball.size > WIDTH) {
        score.player += 1;
        resetBall(-1);
    }

    if (score.ai >= winScore || score.player >= winScore) {
        gameOver = true;
        winner = score.player >= winScore ? "Player" : "Opponent";
        paused = false;
        confirmExit = false;
    }
}

function goToMenu() {
    currentState = gameState.menu;
    paused = false;
    confirmExit = false;
    gameOver = false;
}

function startGame() {
    score.player = 0;
    score.ai = 0;
    player.y = HEIGHT / 2 - PADDLE_HEIGHT / 2;
    ai.y = HEIGHT / 2 - PADDLE_HEIGHT / 2;
    gameMode = selectedMenuIndex === 0 ? "single" : "multi";
    currentState = gameState.playing;
    paused = false;
    confirmExit = false;
    resetBall(Math.random() > 0.5 ? 1 : -1);
}

function drawPaused() {
    ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = "white";
    ctx.font = `${Math.max(28, Math.round(40 * WIDTH / BASE_WIDTH))}px Arial`;
    ctx.textAlign = "center";
    ctx.fillText("PAUSE", WIDTH / 2, HEIGHT / 2);
}

function drawConfirmExit() {
    ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = "white";
    ctx.font = `${Math.max(20, Math.round(28 * WIDTH / BASE_WIDTH))}px Arial`;
    ctx.textAlign = "center";
    ctx.fillText("Are you sure you want to return to menu?", WIDTH / 2, HEIGHT / 2 - 20);
    ctx.font = `${Math.max(14, Math.round(18 * WIDTH / BASE_WIDTH))}px Arial`;
    ctx.fillText("ENTER = Yes   |   ESC = No", WIDTH / 2, HEIGHT / 2 + 20);
}

function drawGameOver() {
    ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = "white";
    ctx.font = `${Math.max(26, Math.round(36 * WIDTH / BASE_WIDTH))}px Arial`;
    ctx.textAlign = "center";
    ctx.fillText(`${winner} wins!`, WIDTH / 2, HEIGHT / 2 - 20);
    ctx.font = `${Math.max(14, Math.round(18 * WIDTH / BASE_WIDTH))}px Arial`;
    ctx.fillText("Press ENTER to return to menu", WIDTH / 2, HEIGHT / 2 + 20);
}

function gameLoop() {
    if (currentState === gameState.playing) {
        if (!paused && !confirmExit && !gameOver) {
            updatePlayer();
            updateRightPaddle();
            updateBall();
        }
    }

    draw();

    if (paused && currentState === gameState.playing && !gameOver) {
        drawPaused();
    }
    if (confirmExit) {
        drawConfirmExit();
    }
    if (gameOver) {
        drawGameOver();
    }

    requestAnimationFrame(gameLoop);
}

window.addEventListener("keydown", (event) => {
    if (currentState === gameState.menu) {
        if (event.key === "ArrowUp") {
            selectedMenuIndex = (selectedMenuIndex + menuOptions.length - 1) % menuOptions.length;
        }
        if (event.key === "ArrowDown") {
            selectedMenuIndex = (selectedMenuIndex + 1) % menuOptions.length;
        }
        if (event.key === "Enter") {
            if (selectedMenuIndex === 2) {
                currentState = gameState.options;
                selectedOptionsIndex = 0;
            } else {
                startGame();
            }
        }
        return;
    }

    if (currentState === gameState.options) {
        if (event.key === "ArrowUp") {
            selectedOptionsIndex = (selectedOptionsIndex + optionsItems.length - 1) % optionsItems.length;
        }
        if (event.key === "ArrowDown") {
            selectedOptionsIndex = (selectedOptionsIndex + 1) % optionsItems.length;
        }
        if (event.key === "ArrowLeft" && selectedOptionsIndex === 1) {
            winScore = Math.max(1, winScore - 1);
        }
        if (event.key === "ArrowRight" && selectedOptionsIndex === 1) {
            winScore = Math.min(15, winScore + 1);
        }
        if (event.key === "Enter") {
            if (selectedOptionsIndex === 0) {
                showInstructions = !showInstructions;
            }
            if (selectedOptionsIndex === 2) {
                currentState = gameState.menu;
            }
        }
        if (event.code === "Escape") {
            currentState = gameState.menu;
        }
        return;
    }

    if (gameOver) {
        if (event.key === "Enter") {
            goToMenu();
        }
        return;
    }

    if (confirmExit) {
        if (event.key === "Enter") {
            goToMenu();
        }
        if (event.code === "Escape") {
            confirmExit = false;
            paused = false;
        }
        return;
    }

    if (event.code === "Escape") {
        if (currentState === gameState.playing && !gameOver) {
            confirmExit = true;
            paused = true;
        }
        return;
    }

    if (event.code === "Space" && currentState === gameState.playing && !gameOver) {
        paused = !paused;
        return;
    }

    if (event.key === "w" || event.key === "W") {
        keys.w = true;
    }
    if (event.key === "s" || event.key === "S") {
        keys.s = true;
    }
    if (event.key === "ArrowUp") {
        keys.ArrowUp = true;
    }
    if (event.key === "ArrowDown") {
        keys.ArrowDown = true;
    }
    if (event.key === "r" || event.key === "R") {
        startGame();
    }
});

canvas.addEventListener("mousemove", (event) => {
    if (currentState === gameState.menu) {
        const pos = getMousePos(event);
        const hoveredIndex = getMenuOptionAt(pos.x, pos.y);
        if (hoveredIndex !== null) {
            selectedMenuIndex = hoveredIndex;
        }
        return;
    }

    if (currentState === gameState.options) {
        const pos = getMousePos(event);
        const hoveredIndex = getOptionsItemAt(pos.x, pos.y);
        if (hoveredIndex !== null) {
            selectedOptionsIndex = hoveredIndex;
        }
    }
});

canvas.addEventListener("mousedown", (event) => {
    const pos = getMousePos(event);
    if (currentState === gameState.menu) {
        const clickedIndex = getMenuOptionAt(pos.x, pos.y);
        if (clickedIndex !== null) {
            selectedMenuIndex = clickedIndex;
            if (clickedIndex === 2) {
                currentState = gameState.options;
                selectedOptionsIndex = 0;
            } else {
                startGame();
            }
        }
        return;
    }

    if (currentState === gameState.options) {
        const clickedIndex = getOptionsItemAt(pos.x, pos.y);
        if (clickedIndex !== null) {
            selectedOptionsIndex = clickedIndex;
            if (clickedIndex === 0) {
                showInstructions = !showInstructions;
            }
            if (clickedIndex === 1) {
                winScore = winScore < 15 ? winScore + 1 : 1;
            }
            if (clickedIndex === 2) {
                currentState = gameState.menu;
            }
        }
    }
});

window.addEventListener("keyup", (event) => {
    if (event.key === "w" || event.key === "W") {
        keys.w = false;
    }
    if (event.key === "s" || event.key === "S") {
        keys.s = false;
    }
    if (event.key === "ArrowUp") {
        keys.ArrowUp = false;
    }
    if (event.key === "ArrowDown") {
        keys.ArrowDown = false;
    }
});
window.addEventListener("resize", resizeCanvas);
resizeCanvas();
resetBall(Math.random() > 0.5 ? 1 : -1);
gameLoop();
