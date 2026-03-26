const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const SysTray = require('systray2').default;

// --- STATE ---
let isPaused = false;
let timer = null;
let countdownInterval = null;
let timeLeft = 0;

const iconPath = path.join(__dirname, 'icon.ico');
const configPath = path.join(__dirname, 'config.json');

// 1. Ambil durasi
function getMinutes() {
    try {
        if (fs.existsSync(configPath)) {
            const data = fs.readFileSync(configPath, 'utf8');
            return JSON.parse(data).minutes || 25;
        }
    } catch (e) { return 25; }
    return 25; 
}

// 2. Update Tray UI
function updateTrayUI() {
    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;
    const timeDisplay = `${minutes}:${seconds.toString().padStart(2, '0')}`;

    tray.sendAction({
        type: 'update-item',
        item: { 
            title: isPaused ? "Status: PAUSED" : `Status: Running (${timeDisplay})`, 
            enabled: false 
        },
        seq_id: 0
    });
}

function showNotification(title, message) {
    const command = `powershell -Command "Add-Type -AssemblyName System.Windows.Forms; $notify = New-Object System.Windows.Forms.NotifyIcon; $notify.Icon = [System.Drawing.Icon]::ExtractAssociatedIcon((Get-Process -Id $PID).Path); $notify.BalloonTipTitle = '${title}'; $notify.BalloonTipText = '${message}'; $notify.Visible = $true; $notify.ShowBalloonTip(5000)"`;
    exec(command);
}

function startTimer(reset = false) {
    if (timer) clearInterval(timer);
    if (countdownInterval) clearInterval(countdownInterval);

    if (reset || timeLeft <= 0) {
        timeLeft = getMinutes() * 60;
    }
    
    isPaused = false;

    countdownInterval = setInterval(() => {
        if (!isPaused) {
            if (timeLeft > 0) {
                timeLeft--;

                if (timeLeft === 300) {
                    showNotification("AutoLock Warning", "Laptop akan terkunci dalam 5 menit lagi!");
                }
                if (timeLeft === 60) {
                    showNotification("AutoLock Critical", "Tinggal 1 menit lagi, Laptop akan terkunci!");
                }

                updateTrayUI();
            } else {
                exec('rundll32.exe user32.dll,LockWorkStation');
                startTimer(true); 
            }
        }
    }, 1000);
}

function cleanupAndExit() {
    if (timer) clearInterval(timer);
    if (countdownInterval) clearInterval(countdownInterval);
    if (tray) tray.kill();
    setTimeout(() => process.exit(0), 500);
}

// --- INISIALISASI TRAY ---
const tray = new SysTray({
    menu: {
        icon: fs.readFileSync(iconPath, { encoding: 'base64' }),
        title: "AutoLock",
        tooltip: "PC Auto Lock Timer",
        items: [
            { title: "Status: Starting...", enabled: false }, 
            { title: "Pause (Turbo Mode)", enabled: true },
            { title: "Resume Timer", enabled: false },
            { title: "Reset Timer", enabled: true },
            { title: "Exit", enabled: true }
        ]
    },
    copyDir: true
});

// --- FORCE START (BYPASS PENDING PROMISE) ---
console.log("Memulai AutoLock (Bypass Mode)...");

// Kita tidak pakai tray.ready(). Kita langsung tembak:
startTimer();

// Tunggu sebentar agar binary eksternal siap menerima pesan pertama
setTimeout(() => {
    updateTrayUI();
    console.log("UI Tray Berhasil Terhubung.");
}, 3000);

// Gunakan onClick bawaan (biasanya tetap jalan meski promise pending)
tray.onClick(action => {
    const id = action.seq_id;

    if (id === 1) { // Pause
        isPaused = true;
        updateTrayUI();
        tray.sendAction({ 
            type: 'update-item', 
            item: { 
                title: 'Pause (Turbo Mode)',  
                enabled: false 
            }, 
            seq_id: 1 
        });
        tray.sendAction({ 
            type: 'update-item', 
            item: { 
                title: 'Resume Timer',  
                enabled: true 
            }, 
            seq_id: 2 
        });
    } 
    else if (id === 2) { // Resume
        isPaused = false;
        startTimer(false);
        tray.sendAction({ 
            type: 'update-item', 
            item: { 
                title: 'Pause (Turbo Mode)',  
                enabled: true 
            }, 
            seq_id: 1 
        });
        tray.sendAction({ 
            type: 'update-item', 
            item: { 
                title: 'Resume Timer',  
                enabled: false 
            }, 
            seq_id: 2 
        });
    } 
    else if (id === 3) { // Reset
        startTimer(true);
        tray.sendAction({ 
            type: 'update-item', 
            item: { 
                title: 'Pause (Turbo Mode)',  
                enabled: true 
            }, 
            seq_id: 1 
        });
        tray.sendAction({ 
            type: 'update-item', 
            item: { 
                title: 'Resume Timer',  
                enabled: false 
            }, 
            seq_id: 2 
        });
    } 
    else if (id === 4) { // Exit
        cleanupAndExit();
    }
});

process.on('SIGINT', cleanupAndExit);