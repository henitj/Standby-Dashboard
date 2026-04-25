/**
 * STANDBY DASHBOARD
 * A responsive 4-quadrant dashboard for always-on displays
 */

// ============================================
// GLOBAL STATE & CONFIGURATION
// ============================================

const CONFIG = {
    POMODORO: {
        WORK_TIME: 25 * 60, // 25 minutes
        BREAK_TIME: 5 * 60  // 5 minutes
    },
    SNAKE: {
        CELL_SIZE: 15,
        INITIAL_SPEED: 150
    },
    MONTHS: [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ],
    WEEKDAYS_SUN: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    WEEKDAYS_MON: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
};

const state = {
    // Clock
    clockInterval: null,

    // Calendar
    currentViewDate: new Date(),
    weekStartsMonday: false,

    // Pomodoro
    pomodoroInterval: null,
    timeRemaining: CONFIG.POMODORO.WORK_TIME,
    isRunning: false,
    isBreak: false,
    totalSessions: 0,
    todaySessions: 0,
    lastDate: null,

    // Snake Game
    snake: [],
    food: null,
    direction: 'right',
    nextDirection: 'right',
    score: 0,
    highScore: 0,
    gameRunning: false,
    gameLoop: null,
    gameUnlocked: false,

    // Settings
    wakeLock: null,
    primaryColor: '#00ff88',
    accentColor: '#ff6b6b',
    burnInProtection: false
};

// ============================================
// DOM ELEMENTS
// ============================================

const DOM = {
    // Clock
    digitalClock: document.getElementById('digitalClock'),
    dateText: document.getElementById('dateText'),
    dayText: document.getElementById('dayText'),

    // Calendar
    calendarMonth: document.getElementById('calendarMonth'),
    calendarYear: document.getElementById('calendarYear'),
    calendarGrid: document.getElementById('calendarGrid'),
    prevMonth: document.getElementById('prevMonth'),
    nextMonth: document.getElementById('nextMonth'),
    todayBtn: document.getElementById('todayBtn'),
    currentDayNumber: document.getElementById('currentDayNumber'),
    currentDaySuffix: document.getElementById('currentDaySuffix'),
    currentDayName: document.getElementById('currentDayName'),
    calendarWeekdays: document.querySelector('.calendar-weekdays'),

    // Pomodoro
    timerDisplay: document.getElementById('timerDisplay'),
    timerLabel: document.getElementById('timerLabel'),
    progressRing: document.getElementById('progressRing'),
    startPauseBtn: document.getElementById('startPauseBtn'),
    resetBtn: document.getElementById('resetBtn'),
    skipBtn: document.getElementById('skipBtn'),
    sessionCount: document.getElementById('sessionCount'),
    todayCount: document.getElementById('todayCount'),
    totalCount: document.getElementById('totalCount'),
    totalHours: document.getElementById('totalHours'),

    // Game
    lockedDoorContainer: document.getElementById('lockedDoorContainer'),
    door: document.getElementById('door'),
    lockChains: document.getElementById('lockChains'),
    lockMessage: document.getElementById('lockMessage'),
    magicKey: document.getElementById('magicKey'),
    snakeGameWrapper: document.getElementById('snakeGameWrapper'),
    snakeCanvas: document.getElementById('snakeCanvas'),
    snakeScore: document.getElementById('snakeScore'),
    snakeHighScore: document.getElementById('snakeHighScore'),
    gameOverlay: document.getElementById('gameOverlay'),
    gameOverTitle: document.getElementById('gameOverTitle'),
    gameOverMessage: document.getElementById('gameOverMessage'),
    startGameBtn: document.getElementById('startGameBtn'),
    lockDoorBtn: document.getElementById('lockDoorBtn'),

    // Settings
    settingsTrigger: document.getElementById('settingsTrigger'),
    modalOverlay: document.getElementById('modalOverlay'),
    modalClose: document.getElementById('modalClose'),
    primaryColor: document.getElementById('primaryColor'),
    accentColor: document.getElementById('accentColor'),
    primaryColorValue: document.getElementById('primaryColorValue'),
    accentColorValue: document.getElementById('accentColorValue'),
    burnInToggle: document.getElementById('burnInToggle'),
    wakeLockToggle: document.getElementById('wakeLockToggle'),
    weekStartMonday: document.getElementById('weekStartMonday'),
    totalPomodoros: document.getElementById('totalPomodoros'),
    totalFocusHours: document.getElementById('totalFocusHours'),
    settingsHighScore: document.getElementById('settingsHighScore'),
    resetDataBtn: document.getElementById('resetDataBtn'),
    saveSettingsBtn: document.getElementById('saveSettingsBtn'),
    burnInOverlay: document.getElementById('burnInOverlay'),

    // Theme presets
    presetBtns: document.querySelectorAll('.preset-btn'),

    // Mobile game controls
    mobileControls: document.querySelectorAll('.mobile-control')
};

// ============================================
// UTILITIES
// ============================================

function padZero(num) {
    return num.toString().padStart(2, '0');
}

function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${padZero(mins)}:${padZero(secs)}`;
}

function saveToStorage(key, value) {
    try {
        localStorage.setItem(`dashboard_${key}`, JSON.stringify(value));
    } catch (e) {
        console.warn('LocalStorage not available:', e);
    }
}

function loadFromStorage(key, defaultValue) {
    try {
        const stored = localStorage.getItem(`dashboard_${key}`);
        return stored ? JSON.parse(stored) : defaultValue;
    } catch (e) {
        console.warn('LocalStorage not available:', e);
        return defaultValue;
    }
}

function getOrdinalSuffix(day) {
    if (day > 3 && day < 21) return 'th';
    switch (day % 10) {
        case 1: return 'st';
        case 2: return 'nd';
        case 3: return 'rd';
        default: return 'th';
    }
}

// ============================================
// CLOCK MODULE
// ============================================

function updateClock() {
    const now = new Date();
    
    // Time
    const hours = padZero(now.getHours());
    const minutes = padZero(now.getMinutes());
    const seconds = padZero(now.getSeconds());
    DOM.digitalClock.textContent = `${hours}:${minutes}:${seconds}`;
    
    // Date
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    DOM.dateText.textContent = now.toLocaleDateString('en-US', options);
    
    // Day
    const dayOptions = { weekday: 'long' };
    DOM.dayText.textContent = now.toLocaleDateString('en-US', dayOptions);
    
    // Check for day change (reset today count)
    const today = now.toDateString();
    if (state.lastDate && state.lastDate !== today) {
        state.todaySessions = 0;
        updatePomodoroStats();
    }
    state.lastDate = today;
    saveToStorage('lastDate', today);
}

function initClock() {
    updateClock();
    state.clockInterval = setInterval(updateClock, 1000);
}

// ============================================
// CALENDAR MODULE
// ============================================

function renderCalendar() {
    const year = state.currentViewDate.getFullYear();
    const month = state.currentViewDate.getMonth();
    const today = new Date();
    
    // Update header
    DOM.calendarMonth.textContent = CONFIG.MONTHS[month];
    DOM.calendarYear.textContent = year;
    
    // Update weekday headers
    const weekdays = state.weekStartsMonday ? CONFIG.WEEKDAYS_MON : CONFIG.WEEKDAYS_SUN;
    DOM.calendarWeekdays.innerHTML = weekdays.map(day => `<span>${day}</span>`).join('');
    
    // Show/hide today button
    const isCurrentMonth = today.getFullYear() === year && today.getMonth() === month;
    DOM.todayBtn.classList.toggle('hidden', isCurrentMonth);
    
    // Calculate first day of month
    const firstDay = new Date(year, month, 1);
    let startingDay = firstDay.getDay();
    
    // Adjust for Monday start
    if (state.weekStartsMonday) {
        startingDay = startingDay === 0 ? 6 : startingDay - 1;
    }
    
    // Get number of days in month
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();
    
    // Clear grid
    DOM.calendarGrid.innerHTML = '';
    
    // Previous month days
    for (let i = startingDay - 1; i >= 0; i--) {
        const day = daysInPrevMonth - i;
        const dayEl = createDayElement(day, true, false);
        DOM.calendarGrid.appendChild(dayEl);
    }
    
    // Current month days
    for (let day = 1; day <= daysInMonth; day++) {
        const isToday = today.getDate() === day && 
                        today.getMonth() === month && 
                        today.getFullYear() === year;
        const dayEl = createDayElement(day, false, isToday);
        
        // Mark weekends
        const dayOfWeek = new Date(year, month, day).getDay();
        if (dayOfWeek === 0 || dayOfWeek === 6) {
            dayEl.classList.add('weekend');
        }
        
        DOM.calendarGrid.appendChild(dayEl);
    }
    
    // Next month days (fill remaining cells)
    const totalCells = DOM.calendarGrid.children.length;
    const remainingCells = totalCells <= 35 ? 35 - totalCells : 42 - totalCells;
    
    for (let day = 1; day <= remainingCells; day++) {
        const dayEl = createDayElement(day, true, false);
        DOM.calendarGrid.appendChild(dayEl);
    }
    
    // Update current date display
    updateCurrentDateDisplay();
}

function createDayElement(day, isOtherMonth, isToday) {
    const el = document.createElement('div');
    el.className = 'calendar-day';
    el.textContent = day;
    
    if (isOtherMonth) {
        el.classList.add('other-month');
    }
    
    if (isToday) {
        el.classList.add('today');
    }
    
    return el;
}

function updateCurrentDateDisplay() {
    const today = new Date();
    const day = today.getDate();
    const monthName = CONFIG.MONTHS[today.getMonth()];
    
    DOM.currentDayNumber.textContent = day;
    DOM.currentDaySuffix.textContent = getOrdinalSuffix(day);
    DOM.currentDayName.textContent = `of ${monthName}`;
}

function navigateMonth(delta) {
    state.currentViewDate.setMonth(state.currentViewDate.getMonth() + delta);
    renderCalendar();
}

function goToToday() {
    state.currentViewDate = new Date();
    renderCalendar();
}

function initCalendar() {
    // Load settings
    state.weekStartsMonday = loadFromStorage('weekStartsMonday', false);
    
    // Event listeners
    DOM.prevMonth.addEventListener('click', () => navigateMonth(-1));
    DOM.nextMonth.addEventListener('click', () => navigateMonth(1));
    DOM.todayBtn.addEventListener('click', goToToday);
    
    // Touch/swipe support for mobile
    let touchStartX = 0;
    let touchEndX = 0;
    
    DOM.calendarGrid.addEventListener('touchstart', (e) => {
        touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });
    
    DOM.calendarGrid.addEventListener('touchend', (e) => {
        touchEndX = e.changedTouches[0].screenX;
        handleSwipe();
    }, { passive: true });
    
    function handleSwipe() {
        const diff = touchStartX - touchEndX;
        if (Math.abs(diff) > 50) {
            if (diff > 0) {
                navigateMonth(1); // Swipe left = next month
            } else {
                navigateMonth(-1); // Swipe right = prev month
            }
        }
    }
    
    // Initial render
    renderCalendar();
}

// ============================================
// POMODORO TIMER MODULE
// ============================================

function updateTimerDisplay() {
    DOM.timerDisplay.textContent = formatTime(state.timeRemaining);
    
    // Update progress ring
    const totalTime = state.isBreak ? CONFIG.POMODORO.BREAK_TIME : CONFIG.POMODORO.WORK_TIME;
    const progress = state.timeRemaining / totalTime;
    const circumference = 2 * Math.PI * 54;
    const offset = circumference * (1 - progress);
    DOM.progressRing.style.strokeDashoffset = offset;
    
    // Update label
    DOM.timerLabel.textContent = state.isBreak ? 'Break Time' : 'Focus Time';
    DOM.timerLabel.classList.toggle('break', state.isBreak);
    
    // Update progress ring color
    DOM.progressRing.style.stroke = state.isBreak 
        ? 'var(--accent)' 
        : 'var(--primary)';
}

function updatePomodoroStats() {
    DOM.sessionCount.textContent = state.totalSessions;
    DOM.todayCount.textContent = state.todaySessions;
    DOM.totalCount.textContent = state.totalSessions;
    
    // Calculate total hours (25 minutes per session)
    const totalMinutes = state.totalSessions * 25;
    const hours = (totalMinutes / 60).toFixed(1);
    DOM.totalHours.textContent = hours;
    
    // Update settings display
    DOM.totalPomodoros.textContent = state.totalSessions;
    DOM.totalFocusHours.textContent = hours;
    DOM.settingsHighScore.textContent = state.highScore;
}

function pomodoroComplete() {
    state.isRunning = false;
    clearInterval(state.pomodoroInterval);
    
    // Play sound
    const sound = document.getElementById('timerCompleteSound');
    if (sound) sound.play().catch(() => {});
    
    if (!state.isBreak) {
        // Work session completed
        state.totalSessions++;
        state.todaySessions++;
        saveToStorage('totalSessions', state.totalSessions);
        saveToStorage('todaySessions', state.todaySessions);
        updatePomodoroStats();
        
        // Trigger magic key animation
        triggerMagicKeyAnimation();
    }
    
    // Switch modes
    state.isBreak = !state.isBreak;
    state.timeRemaining = state.isBreak 
        ? CONFIG.POMODORO.BREAK_TIME 
        : CONFIG.POMODORO.WORK_TIME;
    
    updateTimerDisplay();
    updateStartButton();
}

function startPomodoro() {
    if (state.isRunning) {
        // Pause
        state.isRunning = false;
        clearInterval(state.pomodoroInterval);
    } else {
        // Start
        state.isRunning = true;
        state.pomodoroInterval = setInterval(() => {
            state.timeRemaining--;
            updateTimerDisplay();
            
            if (state.timeRemaining <= 0) {
                pomodoroComplete();
            }
        }, 1000);
    }
    updateStartButton();
}

function resetPomodoro() {
    state.isRunning = false;
    clearInterval(state.pomodoroInterval);
    state.isBreak = false;
    state.timeRemaining = CONFIG.POMODORO.WORK_TIME;
    updateTimerDisplay();
    updateStartButton();
}

function skipPomodoro() {
    state.isRunning = false;
    clearInterval(state.pomodoroInterval);
    state.isBreak = !state.isBreak;
    state.timeRemaining = state.isBreak 
        ? CONFIG.POMODORO.BREAK_TIME 
        : CONFIG.POMODORO.WORK_TIME;
    updateTimerDisplay();
    updateStartButton();
}

function updateStartButton() {
    const btn = DOM.startPauseBtn;
    const icon = btn.querySelector('.btn-icon');
    const text = btn.querySelector('.btn-text');
    
    if (state.isRunning) {
        icon.textContent = '⏸';
        text.textContent = 'Pause';
    } else {
        icon.textContent = '▶';
        text.textContent = 'Start';
    }
}

function initPomodoro() {
    // Load saved data
    state.totalSessions = loadFromStorage('totalSessions', 0);
    state.todaySessions = loadFromStorage('todaySessions', 0);
    state.lastDate = loadFromStorage('lastDate', new Date().toDateString());
    
    // Check if day changed
    const today = new Date().toDateString();
    if (state.lastDate !== today) {
        state.todaySessions = 0;
    }
    
    // Event listeners
    DOM.startPauseBtn.addEventListener('click', startPomodoro);
    DOM.resetBtn.addEventListener('click', resetPomodoro);
    DOM.skipBtn.addEventListener('click', skipPomodoro);
    
    // Initial display
    updateTimerDisplay();
    updatePomodoroStats();
}

// ============================================
// MAGIC KEY & DOOR ANIMATION
// ============================================

function triggerMagicKeyAnimation() {
    const key = DOM.magicKey;
    
    // Position key at start
    key.style.left = '10%';
    key.style.top = '30%';
    key.style.opacity = '1';
    
    // Add animation class
    key.classList.add('animating');
    
    // After animation, unlock door
    setTimeout(() => {
        key.classList.remove('animating');
        key.style.opacity = '0';
        unlockDoor();
    }, 2000);
}

function unlockDoor() {
    state.gameUnlocked = true;
    
    // Animate chains falling
    DOM.lockChains.classList.add('unlocked');
    
    // Animate door opening
    setTimeout(() => {
        DOM.door.classList.add('open');
        DOM.lockMessage.textContent = 'Door unlocked! 🎮';
        
        // Show game after door opens
        setTimeout(() => {
            DOM.lockedDoorContainer.style.display = 'none';
            DOM.snakeGameWrapper.style.display = 'flex';
            initSnakeGame();
        }, 800);
    }, 500);
}

function lockDoor() {
    state.gameUnlocked = false;
    stopSnakeGame();
    
    DOM.snakeGameWrapper.style.display = 'none';
    DOM.lockedDoorContainer.style.display = 'block';
    
    // Reset door appearance
    DOM.door.classList.remove('open');
    DOM.lockChains.classList.remove('unlocked');
    DOM.lockMessage.textContent = 'Complete a Pomodoro to unlock!';
}

// ============================================
// SNAKE GAME MODULE
// ============================================

function initSnakeGame() {
    const canvas = DOM.snakeCanvas;
    const container = canvas.parentElement;
    
    // Set canvas size based on container
    const size = Math.min(container.clientWidth - 40, container.clientHeight - 120);
    const gridSize = Math.floor(size / CONFIG.SNAKE.CELL_SIZE) * CONFIG.SNAKE.CELL_SIZE;
    
    canvas.width = gridSize;
    canvas.height = gridSize;
    
    // Load high score
    state.highScore = loadFromStorage('snakeHighScore', 0);
    DOM.snakeHighScore.textContent = state.highScore;
    
    // Show overlay
    DOM.gameOverlay.classList.remove('hidden');
    DOM.gameOverTitle.textContent = 'Snake Game 🐍';
    DOM.gameOverMessage.textContent = 'Use arrow keys or WASD to move';
}

function startSnakeGame() {
    const canvas = DOM.snakeCanvas;
    const cellSize = CONFIG.SNAKE.CELL_SIZE;
    const cols = Math.floor(canvas.width / cellSize);
    const rows = Math.floor(canvas.height / cellSize);
    
    // Initialize snake
    const startX = Math.floor(cols / 2);
    const startY = Math.floor(rows / 2);
    state.snake = [
        { x: startX, y: startY },
        { x: startX - 1, y: startY },
        { x: startX - 2, y: startY }
    ];
    
    state.direction = 'right';
    state.nextDirection = 'right';
    state.score = 0;
    DOM.snakeScore.textContent = '0';
    
    // Place food
    placeFood();
    
    // Hide overlay
    DOM.gameOverlay.classList.add('hidden');
    
    // Start game loop
    state.gameRunning = true;
    state.gameLoop = setInterval(gameStep, CONFIG.SNAKE.INITIAL_SPEED);
}

function placeFood() {
    const canvas = DOM.snakeCanvas;
    const cellSize = CONFIG.SNAKE.CELL_SIZE;
    const cols = Math.floor(canvas.width / cellSize);
    const rows = Math.floor(canvas.height / cellSize);
    
    let newFood;
    do {
        newFood = {
            x: Math.floor(Math.random() * cols),
            y: Math.floor(Math.random() * rows)
        };
    } while (state.snake.some(seg => seg.x === newFood.x && seg.y === newFood.y));
    
    state.food = newFood;
}

function gameStep() {
    const canvas = DOM.snakeCanvas;
    const ctx = canvas.getContext('2d');
    const cellSize = CONFIG.SNAKE.CELL_SIZE;
    const cols = Math.floor(canvas.width / cellSize);
    const rows = Math.floor(canvas.height / cellSize);
    
    // Update direction
    state.direction = state.nextDirection;
    
    // Calculate new head position
    const head = { ...state.snake[0] };
    
    switch(state.direction) {
        case 'up': head.y--; break;
        case 'down': head.y++; break;
        case 'left': head.x--; break;
        case 'right': head.x++; break;
    }
    
    // Check collisions
    if (
        head.x < 0 || head.x >= cols ||
        head.y < 0 || head.y >= rows ||
        state.snake.some(seg => seg.x === head.x && seg.y === head.y)
    ) {
        gameOver();
        return;
    }
    
    // Add new head
    state.snake.unshift(head);
    
    // Check food
    if (head.x === state.food.x && head.y === state.food.y) {
        state.score++;
        DOM.snakeScore.textContent = state.score;
        placeFood();
    } else {
        state.snake.pop();
    }
    
    // Draw
    drawGame(ctx, cellSize);
}

function drawGame(ctx, cellSize) {
    const canvas = ctx.canvas;
    
    // Clear
    ctx.fillStyle = '#0a0a0a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw grid (subtle)
    ctx.strokeStyle = '#1a1a1a';
    ctx.lineWidth = 0.5;
    for (let x = 0; x <= canvas.width; x += cellSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
    }
    for (let y = 0; y <= canvas.height; y += cellSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
    }
    
    // Draw snake
    state.snake.forEach((segment, index) => {
        const isHead = index === 0;
        ctx.fillStyle = isHead ? state.primaryColor : state.primaryColor + '99';
        ctx.shadowColor = state.primaryColor;
        ctx.shadowBlur = isHead ? 10 : 5;
        
        ctx.beginPath();
        ctx.roundRect(
            segment.x * cellSize + 1,
            segment.y * cellSize + 1,
            cellSize - 2,
            cellSize - 2,
            4
        );
        ctx.fill();
    });
    
    // Draw food
    ctx.shadowColor = state.accentColor;
    ctx.shadowBlur = 15;
    ctx.fillStyle = state.accentColor;
    ctx.beginPath();
    ctx.arc(
        state.food.x * cellSize + cellSize / 2,
        state.food.y * cellSize + cellSize / 2,
        cellSize / 2 - 2,
        0,
        Math.PI * 2
    );
    ctx.fill();
    
    ctx.shadowBlur = 0;
}

function gameOver() {
    state.gameRunning = false;
    clearInterval(state.gameLoop);
    
    // Update high score
    if (state.score > state.highScore) {
        state.highScore = state.score;
        saveToStorage('snakeHighScore', state.highScore);
        DOM.snakeHighScore.textContent = state.highScore;
        DOM.settingsHighScore.textContent = state.highScore;
    }
    
    // Show overlay
    DOM.gameOverlay.classList.remove('hidden');
    DOM.gameOverTitle.textContent = 'Game Over!';
    DOM.gameOverMessage.textContent = `Score: ${state.score}`;
}

function stopSnakeGame() {
    state.gameRunning = false;
    clearInterval(state.gameLoop);
}

function handleKeyPress(e) {
    if (!state.gameRunning) return;
    
    const key = e.key.toLowerCase();
    const directions = {
        'arrowup': 'up', 'w': 'up',
        'arrowdown': 'down', 's': 'down',
        'arrowleft': 'left', 'a': 'left',
        'arrowright': 'right', 'd': 'right'
    };
    
    const newDir = directions[key];
    if (!newDir) return;
    
    // Prevent reverse direction
    const opposites = { up: 'down', down: 'up', left: 'right', right: 'left' };
    if (opposites[newDir] !== state.direction) {
        state.nextDirection = newDir;
    }
    
    e.preventDefault();
}

function initGameControls() {
    // Keyboard controls
    document.addEventListener('keydown', handleKeyPress);
    
    // Game buttons
    DOM.startGameBtn.addEventListener('click', startSnakeGame);
    DOM.lockDoorBtn.addEventListener('click', lockDoor);
    
    // Mobile controls
    DOM.mobileControls.forEach(btn => {
        btn.addEventListener('click', () => {
            if (!state.gameRunning) return;
            
            const dir = btn.dataset.dir;
            const opposites = { up: 'down', down: 'up', left: 'right', right: 'left' };
            if (opposites[dir] !== state.direction) {
                state.nextDirection = dir;
            }
        });
    });
}

// ============================================
// SETTINGS MODULE
// ============================================

function openSettings() {
    DOM.modalOverlay.classList.add('active');
    
    // Load current values
    DOM.primaryColor.value = state.primaryColor;
    DOM.accentColor.value = state.accentColor;
    DOM.primaryColorValue.textContent = state.primaryColor;
    DOM.accentColorValue.textContent = state.accentColor;
    DOM.burnInToggle.checked = state.burnInProtection;
    DOM.weekStartMonday.checked = state.weekStartsMonday;
}

function closeSettings() {
    DOM.modalOverlay.classList.remove('active');
}

function saveSettings() {
    // Theme
    state.primaryColor = DOM.primaryColor.value;
    state.accentColor = DOM.accentColor.value;
    applyTheme();
    saveToStorage('primaryColor', state.primaryColor);
    saveToStorage('accentColor', state.accentColor);
    
    // Burn-in protection
    state.burnInProtection = DOM.burnInToggle.checked;
    DOM.burnInOverlay.classList.toggle('active', state.burnInProtection);
    saveToStorage('burnInProtection', state.burnInProtection);
    
    // Week start
    state.weekStartsMonday = DOM.weekStartMonday.checked;
    saveToStorage('weekStartsMonday', state.weekStartsMonday);
    renderCalendar();
    
    // Wake lock
    const wakeLockEnabled = DOM.wakeLockToggle.checked;
    if (wakeLockEnabled) {
        requestWakeLock();
    } else {
        releaseWakeLock();
    }
    
    closeSettings();
}

function applyTheme() {
    document.documentElement.style.setProperty('--primary', state.primaryColor);
    document.documentElement.style.setProperty('--accent', state.accentColor);
    document.documentElement.style.setProperty(
        '--shadow-color', 
        state.primaryColor + '1a'
    );
}

function resetData() {
    if (!confirm('Are you sure you want to reset all data? This cannot be undone.')) {
        return;
    }
    
    // Clear localStorage
    const keysToRemove = [
        'totalSessions', 'todaySessions', 'lastDate',
        'snakeHighScore', 'primaryColor', 'accentColor',
        'burnInProtection', 'weekStartsMonday'
    ];
    
    keysToRemove.forEach(key => {
        localStorage.removeItem(`dashboard_${key}`);
    });
    
    // Reload page
    location.reload();
}

function initSettings() {
    // Load saved settings
    state.primaryColor = loadFromStorage('primaryColor', '#00ff88');
    state.accentColor = loadFromStorage('accentColor', '#ff6b6b');
    state.burnInProtection = loadFromStorage('burnInProtection', false);
    state.highScore = loadFromStorage('snakeHighScore', 0);
    
    // Apply settings
    applyTheme();
    DOM.burnInOverlay.classList.toggle('active', state.burnInProtection);
    
    // Event listeners
    DOM.settingsTrigger.addEventListener('click', openSettings);
    DOM.modalClose.addEventListener('click', closeSettings);
    DOM.saveSettingsBtn.addEventListener('click', saveSettings);
    DOM.resetDataBtn.addEventListener('click', resetData);
    
    // Close modal on overlay click
    DOM.modalOverlay.addEventListener('click', (e) => {
        if (e.target === DOM.modalOverlay) closeSettings();
    });
    
    // Close modal on Escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && DOM.modalOverlay.classList.contains('active')) {
            closeSettings();
        }
    });
    
    // Color picker updates
    DOM.primaryColor.addEventListener('input', (e) => {
        DOM.primaryColorValue.textContent = e.target.value;
    });
    DOM.accentColor.addEventListener('input', (e) => {
        DOM.accentColorValue.textContent = e.target.value;
    });
    
    // Theme presets
    DOM.presetBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            DOM.primaryColor.value = btn.dataset.primary;
            DOM.accentColor.value = btn.dataset.accent;
            DOM.primaryColorValue.textContent = btn.dataset.primary;
            DOM.accentColorValue.textContent = btn.dataset.accent;
        });
    });
}

// ============================================
// WAKE LOCK API
// ============================================

async function requestWakeLock() {
    if ('wakeLock' in navigator) {
        try {
            state.wakeLock = await navigator.wakeLock.request('screen');
            console.log('Wake Lock active');
            
            state.wakeLock.addEventListener('release', () => {
                console.log('Wake Lock released');
            });
        } catch (err) {
            console.log('Wake Lock error:', err);
        }
    }
}

function releaseWakeLock() {
    if (state.wakeLock) {
        state.wakeLock.release();
        state.wakeLock = null;
    }
}

// Re-acquire wake lock on visibility change
document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && DOM.wakeLockToggle.checked) {
        requestWakeLock();
    }
});

// ============================================
// INITIALIZATION
// ============================================

function init() {
    console.log('🖥️ Standby Dashboard initializing...');
    
    // Initialize all modules
    initClock();
    initCalendar();
    initPomodoro();
    initGameControls();
    initSettings();
    
    // Request wake lock on load
    requestWakeLock();
    
    console.log('✅ Dashboard ready!');
}

// Start when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

// Polyfill for roundRect (Safari support)
if (!CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function(x, y, w, h, r) {
        if (w < 2 * r) r = w / 2;
        if (h < 2 * r) r = h / 2;
        this.moveTo(x + r, y);
        this.arcTo(x + w, y, x + w, y + h, r);
        this.arcTo(x + w, y + h, x, y + h, r);
        this.arcTo(x, y + h, x, y, r);
        this.arcTo(x, y, x + w, y, r);
        this.closePath();
    };
}