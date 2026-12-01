// PongForce — 최소 Pong 프로토타입 + 중력
// 막대 하나, 공 하나. 막대는 아래에서 좌우로, 공은 중력을 받으며 튕긴다.

// ── 상수 ──────────────────────────────────────────────
const CANVAS_W = 800;
const CANVAS_H = 600;

const PADDLE_W = 120;
const PADDLE_H = 16;
const PADDLE_SPEED = 8;
const PADDLE_MARGIN = 48;

const BALL_R = 10;
const BALL_SPEED = 12;
const MAX_BOUNCE_DEG = 60;
const MAX_FALL_SPEED = 14; // 낙하 속도 상한 (패들 관통 방지)

const GRAVITY_MIN = 0;
const GRAVITY_MAX = 0.5;
const GRAVITY_STEP = 0.01;
const GRAVITY_DEFAULT = 0.2;

const COLOR_BG = '#0f1226';
const COLOR_FG = '#f2f4ff';

const STATE = {
  READY: 'READY',
  PLAYING: 'PLAYING',
  GAME_OVER: 'GAME_OVER',
};

// ── 상태 ──────────────────────────────────────────────
let state = STATE.READY;
let score = 0;
let paddle;
let ball;
let gravity = GRAVITY_DEFAULT;

let gravitySlider;
let gravityOutput;

// ── p5 생명주기 ───────────────────────────────────────
function setup() {
  createCanvas(CANVAS_W, CANVAS_H).parent('stage');
  textFont('monospace');

  setupGravityControl();
  resetGame();
}

function draw() {
  background(COLOR_BG);

  if (state === STATE.PLAYING) {
    updatePaddle();
    updateBall();
  }

  render();
}

// ── 중력 슬라이더 ─────────────────────────────────────
function setupGravityControl() {
  gravitySlider = document.getElementById('gravity');
  gravityOutput = document.getElementById('gravity-value');

  gravitySlider.min = GRAVITY_MIN;
  gravitySlider.max = GRAVITY_MAX;
  gravitySlider.step = GRAVITY_STEP;
  gravitySlider.value = GRAVITY_DEFAULT;

  gravitySlider.addEventListener('input', () => {
    gravity = parseFloat(gravitySlider.value);
    renderGravityValue();
  });

  // 마우스로 조절을 끝내면 포커스를 반납해 게임 키 입력이 바로 먹게 한다
  gravitySlider.addEventListener('pointerup', () => gravitySlider.blur());

  document.getElementById('reset-gravity').addEventListener('click', () => {
    gravity = GRAVITY_DEFAULT;
    gravitySlider.value = GRAVITY_DEFAULT;
    renderGravityValue();
  });

  renderGravityValue();
}

function renderGravityValue() {
  gravityOutput.textContent = gravity.toFixed(2);
}

// ── 초기화 ────────────────────────────────────────────
function resetGame() {
  resetPaddle();
  resetBall();
  score = 0;
  state = STATE.READY;
}

function resetPaddle() {
  paddle = {
    x: (CANVAS_W - PADDLE_W) / 2,
    y: CANVAS_H - PADDLE_MARGIN - PADDLE_H,
    w: PADDLE_W,
    h: PADDLE_H,
    speed: PADDLE_SPEED,
  };
}

function resetBall() {
  // 수직 기준 좌우 각도: 시작 방향을 살짝 무작위로
  const angle = radians(random(-30, 30));

  ball = {
    x: CANVAS_W / 2,
    y: paddle.y - BALL_R - 24,
    r: BALL_R,
    vx: BALL_SPEED * Math.sin(angle),
    vy: -BALL_SPEED * Math.cos(angle),
  };
}

function startGame() {
  state = STATE.PLAYING;
}

function restart() {
  resetGame();
  state = STATE.PLAYING;
}

// ── 입력 ──────────────────────────────────────────────
function isRangeFocused() {
  const el = document.activeElement;
  return !!el && el.tagName === 'INPUT';
}

function updatePaddle() {
  // 슬라이더를 방향키로 조절하는 중에는 패들이 움직이지 않게 한다
  if (isRangeFocused()) return;

  if (keyIsDown(LEFT_ARROW) || keyIsDown(65)) paddle.x -= paddle.speed;
  if (keyIsDown(RIGHT_ARROW) || keyIsDown(68)) paddle.x += paddle.speed;

  paddle.x = constrain(paddle.x, 0, CANVAS_W - paddle.w);
}

function keyPressed() {
  // 버튼 클릭 직후의 스페이스는 버튼 동작에 맡긴다
  if (document.activeElement && document.activeElement.tagName === 'BUTTON') {
    return;
  }

  if (key === ' ') {
    if (state === STATE.READY) startGame();
    else if (state === STATE.GAME_OVER) restart();
    return false;
  }

  if (key === 'r' || key === 'R') {
    if (state === STATE.GAME_OVER) restart();
    return false;
  }

  if (!isRangeFocused() && (keyCode === LEFT_ARROW || keyCode === RIGHT_ARROW)) {
    return false;
  }
}

// ── 물리 ──────────────────────────────────────────────
function updateBall() {
  // 중력: 매 프레임 아래 방향으로 가속, 낙하 속도는 상한을 둔다
  ball.vy = constrain(ball.vy + gravity, -MAX_FALL_SPEED, MAX_FALL_SPEED);

  ball.x += ball.vx;
  ball.y += ball.vy;

  // 좌우 벽
  if (ball.x - ball.r < 0) {
    ball.x = ball.r;
    ball.vx = Math.abs(ball.vx);
  }
  if (ball.x + ball.r > CANVAS_W) {
    ball.x = CANVAS_W - ball.r;
    ball.vx = -Math.abs(ball.vx);
  }

  // 위쪽 벽: 공이 다시 아래로 내려오게 한다
  if (ball.y - ball.r < 0) {
    ball.y = ball.r;
    ball.vy = Math.abs(ball.vy);
  }

  // 패들: 내려오는 중일 때만 반사해 중복 판정을 막는다
  if (ball.vy > 0 && hitsPaddle()) bounceOffPaddle();

  // 바닥: 놓침
  if (ball.y - ball.r > CANVAS_H) {
    state = STATE.GAME_OVER;
  }
}

function hitsPaddle() {
  const closestX = constrain(ball.x, paddle.x, paddle.x + paddle.w);
  const closestY = constrain(ball.y, paddle.y, paddle.y + paddle.h);
  return dist(ball.x, ball.y, closestX, closestY) <= ball.r;
}

function bounceOffPaddle() {
  const centerX = paddle.x + paddle.w / 2;
  const offset = constrain((ball.x - centerX) / (paddle.w / 2), -1, 1);
  const angle = radians(offset * MAX_BOUNCE_DEG);

  ball.vx = BALL_SPEED * Math.sin(angle);
  ball.vy = -BALL_SPEED * Math.cos(angle);

  // 겹침 해소: 공을 패들 바로 위로 밀어낸다
  ball.y = paddle.y - ball.r;

  score++;
}

// ── 렌더링 ────────────────────────────────────────────
function render() {
  noStroke();
  fill(COLOR_FG);

  rect(paddle.x, paddle.y, paddle.w, paddle.h, paddle.h / 2);
  circle(ball.x, ball.y, ball.r * 2);

  textAlign(LEFT, TOP);
  textSize(18);
  text(`SCORE: ${score}`, 24, 20);

  if (state === STATE.READY) {
    message('SPACE로 시작');
  } else if (state === STATE.GAME_OVER) {
    message('GAME OVER', 'R 또는 SPACE로 재시작');
  }
}

function message(title, subtitle) {
  textAlign(CENTER, CENTER);
  fill(COLOR_FG);

  textSize(32);
  text(title, CANVAS_W / 2, CANVAS_H / 2 - (subtitle ? 18 : 0));

  if (subtitle) {
    textSize(16);
    text(subtitle, CANVAS_W / 2, CANVAS_H / 2 + 26);
  }
}
