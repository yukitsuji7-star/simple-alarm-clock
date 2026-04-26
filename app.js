const clockEl = document.getElementById('clock');
const dateEl = document.getElementById('date');
const alarmTimeInput = document.getElementById('alarmTime');
const addBtn = document.getElementById('addBtn');
const alarmList = document.getElementById('alarmList');
const modal = document.getElementById('modal');
const modalTime = document.getElementById('modalTime');
const dismissBtn = document.getElementById('dismissBtn');

let alarms = JSON.parse(localStorage.getItem('alarms') || '[]');
let audioCtx = null;
let ringingNodes = [];

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function pad(n) { return String(n).padStart(2, '0'); }

function tick() {
  const now = new Date();
  clockEl.textContent = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  dateEl.textContent = `${DAYS[now.getDay()]}, ${MONTHS[now.getMonth()]} ${now.getDate()} ${now.getFullYear()}`;

  const hhmm = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const ss = now.getSeconds();

  if (ss === 0) {
    alarms.forEach(alarm => {
      if (alarm.enabled && alarm.time === hhmm) {
        triggerAlarm(alarm);
      }
    });
  }
}

function triggerAlarm(alarm) {
  alarm.ringing = true;
  save();
  render();
  modalTime.textContent = alarm.time;
  modal.classList.remove('hidden');
  playSound();
}

function playSound() {
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();

  function beep() {
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, audioCtx.currentTime);
    osc.frequency.setValueAtTime(660, audioCtx.currentTime + 0.2);
    gain.gain.setValueAtTime(0.4, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.6);
    osc.start(audioCtx.currentTime);
    osc.stop(audioCtx.currentTime + 0.6);
    ringingNodes.push(osc);
  }

  beep();
  const interval = setInterval(() => {
    if (!audioCtx) { clearInterval(interval); return; }
    beep();
  }, 900);
  ringingNodes.push({ stop: () => clearInterval(interval) });
}

function stopSound() {
  ringingNodes.forEach(n => { try { n.stop(); } catch(e) {} });
  ringingNodes = [];
  if (audioCtx) { audioCtx.close(); audioCtx = null; }
}

dismissBtn.addEventListener('click', () => {
  stopSound();
  modal.classList.add('hidden');
  alarms.forEach(a => a.ringing = false);
  save();
  render();
});

addBtn.addEventListener('click', () => {
  const time = alarmTimeInput.value;
  if (!time) return;
  if (alarms.some(a => a.time === time)) return;
  alarms.push({ id: Date.now(), time, enabled: true, ringing: false });
  alarms.sort((a, b) => a.time.localeCompare(b.time));
  save();
  render();
  alarmTimeInput.value = '';
});

function toggleAlarm(id) {
  const alarm = alarms.find(a => a.id === id);
  if (alarm) { alarm.enabled = !alarm.enabled; save(); render(); }
}

function deleteAlarm(id) {
  alarms = alarms.filter(a => a.id !== id);
  save();
  render();
}

function save() {
  localStorage.setItem('alarms', JSON.stringify(alarms));
}

function render() {
  if (alarms.length === 0) {
    alarmList.innerHTML = '<li class="empty">No alarms set</li>';
    return;
  }
  alarmList.innerHTML = alarms.map(alarm => `
    <li class="alarm-item ${alarm.enabled ? 'active' : ''} ${alarm.ringing ? 'ringing' : ''}" data-id="${alarm.id}">
      <span class="alarm-time">${alarm.time}</span>
      <div class="alarm-controls">
        <label class="toggle">
          <input type="checkbox" ${alarm.enabled ? 'checked' : ''} onchange="toggleAlarm(${alarm.id})">
          <span class="slider"></span>
        </label>
        <button class="delete-btn" onclick="deleteAlarm(${alarm.id})">✕</button>
      </div>
    </li>
  `).join('');
}

render();
setInterval(tick, 1000);
tick();
