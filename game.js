
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// Game elements
const scoreDisplay = document.getElementById("score");
const livesDisplay = document.getElementById("lives");
const levelDisplay = document.getElementById("level");

const startScreen = document.getElementById("startScreen");
const pauseScreen = document.getElementById("pauseScreen");
const endScreen = document.getElementById("endScreen");

const startButton = document.getElementById("startButton");
const pauseButton = document.getElementById("pauseButton");
const resumeButton = document.getElementById("resumeButton");
const restartButton = document.getElementById("restartButton");
const soundButton = document.getElementById("soundButton");

// Pastel brick colours - solid colours only!
const brickColors = [
    "#F4B6C9",
    "#CDBCEB",
    "#AFCFEF",
    "#B8E4CF",
    "#F8DEA0"
];

// Game variables
let score = 0;
let lives = 3;
let level = 1;

let running = false;
let gameOver = false;
let paused = false;
let soundOn = true;

let animationId;
let audioContext;

// Background music settings
let musicEnabled = true;
let musicTimer = null;
let musicIndex = 0;

// Soft dreamy melody
const melody = [
    523.25, 659.25, 783.99, 659.25,
    587.33, 698.46, 880.00, 698.46,
    523.25, 659.25, 783.99, 1046.50,
    880.00, 783.99, 659.25, 587.33
];

// Play one gentle music note
function playMusicNote(frequency) {

    if (!audioContext) return;

    const oscillator = audioContext.createOscillator();
    const volume = audioContext.createGain();

    oscillator.type = "sine";
    oscillator.frequency.value = frequency;

    const now = audioContext.currentTime;

    volume.gain.setValueAtTime(0.001, now);

    volume.gain.linearRampToValueAtTime(
        0.035,
        now + 0.15
    );

    volume.gain.exponentialRampToValueAtTime(
        0.001,
        now + 0.9
    );

    oscillator.connect(volume);
    volume.connect(audioContext.destination);

    oscillator.start(now);
    oscillator.stop(now + 0.95);
}

// Start background music
function startMusic() {

    if (!musicEnabled || !running || paused) return;

    if (musicTimer !== null) return;

    audioContext ??= new (
        window.AudioContext || window.webkitAudioContext
    )();

    audioContext.resume();

    function playNextNote() {

        if (!musicEnabled || paused || !running) return;

        playMusicNote(melody[musicIndex]);

        musicIndex = (musicIndex + 1) % melody.length;
    }

    playNextNote();

    musicTimer = setInterval(playNextNote, 650);
}

// Stop background music
function stopMusic() {

    if (musicTimer !== null) {
        clearInterval(musicTimer);
        musicTimer = null;
    }
}


// Paddle
const paddle = {
    width: 115,
    height: 13,
    x: 342.5,
    y: 460,
    speed: 8
};

// Ball
const ball = {
    x: 400,
    y: 435,
    radius: 9,
    dx: 4,
    dy: -4
};

// Keyboard controls
const keys = {
    left: false,
    right: false
};

// Brick settings
const brickSettings = {
    rows: 5,
    columns: 8,
    width: 82,
    height: 22,
    gap: 10,
    top: 65,
    left: 40
};

let bricks = [];

// Create bricks
function createBricks() {

    bricks = [];

    for (let row = 0; row < brickSettings.rows; row++) {

        for (let col = 0; col < brickSettings.columns; col++) {

            bricks.push({
                x: brickSettings.left +
                   col * (brickSettings.width + brickSettings.gap),

                y: brickSettings.top +
                   row * (brickSettings.height + brickSettings.gap),

                width: brickSettings.width,
                height: brickSettings.height,

                color: brickColors[row % brickColors.length],

                visible: true
            });
        }
    }
}

// Reset ball and paddle
function resetBall() {

    ball.x = canvas.width / 2;
    ball.y = paddle.y - 25;

    ball.dx = 4 + (level - 1) * 0.4;
    ball.dy = -(4 + (level - 1) * 0.4);

    paddle.x = (canvas.width - paddle.width) / 2;
}

// Update scoreboard
function updateScoreboard() {

    scoreDisplay.textContent = score;
    livesDisplay.textContent = "♥ ".repeat(lives);
    levelDisplay.textContent = level;
}

// Sound effects
function playSound(frequency = 500) {

    if (!soundOn) return;

    try {

        audioContext ??= new (window.AudioContext ||
            window.webkitAudioContext)();

        if (audioContext.state === "suspended") {
            audioContext.resume();
        }

        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        oscillator.connect(gain);
        gain.connect(audioContext.destination);

        oscillator.frequency.value = frequency;
        oscillator.type = "sine";

        gain.gain.setValueAtTime(
            0.08,
            audioContext.currentTime
        );

        gain.gain.exponentialRampToValueAtTime(
            0.001,
            audioContext.currentTime + 0.12
        );

        oscillator.start();
        oscillator.stop(audioContext.currentTime + 0.12);

    } catch (error) {
        console.log("Audio unavailable:", error);
    }
}

// Draw rounded rectangle
function roundedRect(x, y, width, height, radius) {

    ctx.beginPath();

    ctx.roundRect(
        x,
        y,
        width,
        height,
        radius
    );

    ctx.fill();
}

// Draw paddle
function drawPaddle() {

    ctx.fillStyle = "#EBA9C5";

    roundedRect(
        paddle.x,
        paddle.y,
        paddle.width,
        paddle.height,
        10
    );

    // Small decorative hearts
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "12px Arial";
    ctx.fillText(
        "♥",
        paddle.x + paddle.width / 2 - 5,
        paddle.y + 12
    );
}

// Draw star ball
function drawBall() {

    ctx.save();

    ctx.shadowColor = "#E5A6C8";
    ctx.shadowBlur = 15;

    ctx.fillStyle = "#F6C96B";

    ctx.beginPath();

    ctx.arc(
        ball.x,
        ball.y,
        ball.radius,
        0,
        Math.PI * 2
    );

    ctx.fill();

    ctx.restore();

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "12px Arial";
    ctx.textAlign = "center";

    ctx.fillText("✦", ball.x, ball.y + 4);

    ctx.textAlign = "left";
}

// Draw bricks
function drawBricks() {

    bricks.forEach(brick => {

        if (!brick.visible) return;

        ctx.fillStyle = brick.color;

        ctx.shadowColor = "#DCCFE0";
        ctx.shadowBlur = 5;

        roundedRect(
            brick.x,
            brick.y,
            brick.width,
            brick.height,
            7
        );

        ctx.shadowBlur = 0;
    });
}

// Background decorations
function drawBackground() {

    ctx.fillStyle = "#FFFAFD";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#F2DFEC";
    ctx.font = "20px Arial";

    ctx.fillText("✧", 20, 30);
    ctx.fillText("✦", 750, 35);
    ctx.fillText("♡", 20, 475);
    ctx.fillText("✧", 750, 475);
}

// Move paddle
function movePaddle() {

    if (keys.left && paddle.x > 0) {
        paddle.x -= paddle.speed;
    }

    if (
        keys.right &&
        paddle.x + paddle.width < canvas.width
    ) {
        paddle.x += paddle.speed;
    }
}

// Move ball and detect collisions
function moveBall() {

    ball.x += ball.dx;
    ball.y += ball.dy;

    // Left and right walls
    if (
        ball.x + ball.radius > canvas.width ||
        ball.x - ball.radius < 0
    ) {
        ball.dx *= -1;
        playSound(450);
    }

    // Top wall
    if (ball.y - ball.radius < 0) {
        ball.dy *= -1;
        playSound(450);
    }

    // Paddle collision
    if (
        ball.dy > 0 &&
        ball.y + ball.radius >= paddle.y &&
        ball.y - ball.radius <= paddle.y + paddle.height &&
        ball.x >= paddle.x &&
        ball.x <= paddle.x + paddle.width
    ) {

        ball.dy = -Math.abs(ball.dy);

        // Change bounce direction depending on where it hits
        const hitPosition =
            (ball.x - (paddle.x + paddle.width / 2)) /
            (paddle.width / 2);

        ball.dx = hitPosition * 5;

        playSound(650);
    }

    // Brick collision
    bricks.forEach(brick => {

        if (!brick.visible) return;

        if (
            ball.x + ball.radius > brick.x &&
            ball.x - ball.radius < brick.x + brick.width &&
            ball.y + ball.radius > brick.y &&
            ball.y - ball.radius < brick.y + brick.height
        ) {

            brick.visible = false;

            ball.dy *= -1;

            score += 10;

            updateScoreboard();
            playSound(800);
        }
    });

    // Ball falls below the screen
    if (ball.y - ball.radius > canvas.height) {

        lives--;

        updateScoreboard();

        playSound(250);

        if (lives <= 0) {
            finishGame(false);
        } else {
            resetBall();
        }
    }

    // Check whether all bricks are destroyed
    if (bricks.every(brick => !brick.visible)) {

        if (level >= 3) {
            finishGame(true);
        } else {
            level++;
            updateScoreboard();
            createBricks();
            resetBall();
        }
    }
}

// Main game loop
function gameLoop() {

    if (!running || paused || gameOver) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    drawBackground();

    movePaddle();
    moveBall();

    drawBricks();
    drawPaddle();
    drawBall();

    animationId = requestAnimationFrame(gameLoop);
}

// Start game
function startGame() {

    cancelAnimationFrame(animationId);

    score = 0;
    lives = 3;
    level = 1;

    running = true;
    paused = false;
    gameOver = false;

    startScreen.classList.add("hidden");
    pauseScreen.classList.add("hidden");
    endScreen.classList.add("hidden");

    createBricks();
    resetBall();
    updateScoreboard();
    musicIndex = 0;
startMusic();

    gameLoop();
}

// Pause game
function pauseGame() {

    if (!running || gameOver) return;

    paused = true;

    pauseScreen.classList.remove("hidden");

    pauseButton.textContent = "▶ Resume";
    stopMusic();
}

// Resume game
function resumeGame() {

    if (!running || gameOver) return;

    paused = false;

    pauseScreen.classList.add("hidden");

    pauseButton.textContent = "⏸ Pause";
    startMusic();

    gameLoop();
}

// End game
function finishGame(won) {

    running = false;
    gameOver = true;

    cancelAnimationFrame(animationId);
    stopMusic();

    document.getElementById("endTitle").textContent =
        won ? "You Won! 🎀" : "Game Over! 💗";

    document.getElementById("finalScore").textContent =
        "Your final score: " + score;

    endScreen.classList.remove("hidden");
}

// Keyboard input
document.addEventListener("keydown", event => {

    if (
        ["ArrowLeft", "ArrowRight", " "].includes(event.key)
    ) {
        event.preventDefault();
    }

    if (
        event.key === "ArrowLeft" ||
        event.key.toLowerCase() === "a"
    ) {
        keys.left = true;
    }

    if (
        event.key === "ArrowRight" ||
        event.key.toLowerCase() === "d"
    ) {
        keys.right = true;
    }

    if (event.key.toLowerCase() === "p") {

        if (paused) {
            resumeGame();
        } else {
            pauseGame();
        }
    }
});

document.addEventListener("keyup", event => {

    if (
        event.key === "ArrowLeft" ||
        event.key.toLowerCase() === "a"
    ) {
        keys.left = false;
    }

    if (
        event.key === "ArrowRight" ||
        event.key.toLowerCase() === "d"
    ) {
        keys.right = false;
    }
});

// Button events
startButton.addEventListener("click", startGame);

restartButton.addEventListener("click", startGame);

resumeButton.addEventListener("click", resumeGame);

pauseButton.addEventListener("click", () => {

    if (paused) {
        resumeGame();
    } else {
        pauseGame();
    }
});

soundButton.addEventListener("click", () => {

    soundOn = !soundOn;

    soundButton.textContent = soundOn
        ? "🔊 Sound On"
        : "🔇 Sound Off";
});

// Initial screen
createBricks();
drawBackground();
musicButton.addEventListener("click", () => {
    musicEnabled = !musicEnabled;

    if (musicEnabled) {
        musicButton.textContent = "🎵 Music On";
        startMusic();
    } else {
        musicButton.textContent = "🔇 Music Off";
        stopMusic();
    }
});
drawBricks();
drawPaddle();
drawBall();

updateScoreboard();
