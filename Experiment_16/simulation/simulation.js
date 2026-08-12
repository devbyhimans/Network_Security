/* ════════════════════════════════════════════════════════
   Experiment 16 – Docker Network Security Lab
   ENHANCED Interactive Simulation — Teaching Mode
   Features: Step narration, tooltips, animated popups,
   packet labels, phase explanations, concept highlights
════════════════════════════════════════════════════════ */

'use strict';

// ─── State ───────────────────────────────────────────────────
const state = {
  setupDone: 0,
  totalSetup: 7,
  networkReady: false,
  victimRunning: false,
  attackerRunning: false,
  listenerRunning: false,
  scanning: false,
  attacking: false,
  packetsSent: 0,
  openPorts: [],
  captureRunning: false,
};

// ─── Helpers ──────────────────────────────────────────────────
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
function randInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function randPort() { return randInt(32768, 60999); }
function randSeq() { return randInt(100000000, 4000000000); }

function nowStr() {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2,'0');
  const mm = String(d.getMinutes()).padStart(2,'0');
  const ss = String(d.getSeconds()).padStart(2,'0');
  const us = String(d.getMilliseconds()).padStart(3,'0') + '000';
  return `${hh}:${mm}:${ss}.${us}`;
}

function setGlobalStatus(label, cls) {
  document.getElementById('statusText').textContent = label;
  const dot = document.querySelector('.status-dot');
  dot.className = 'status-dot ' + cls;
}

function updateStats() {
  document.getElementById('statPackets').textContent = state.packetsSent;
  document.getElementById('statPorts').textContent   = state.openPorts.length;
}

function addTermLine(parent, cls, text) {
  const d = document.createElement('div');
  d.className = 'term-line ' + cls;
  d.textContent = text;
  parent.appendChild(d);
  parent.scrollTop = parent.scrollHeight;
}

// ════════════════════════════════════════════════════════
//  TEACHING POPUP SYSTEM
// ════════════════════════════════════════════════════════
let popupQueue = [];
let popupShowing = false;

function showTeachingPopup(title, body, color = '#06b6d4', duration = 4000) {
  popupQueue.push({ title, body, color, duration });
  if (!popupShowing) drainPopupQueue();
}

function drainPopupQueue() {
  if (popupQueue.length === 0) { popupShowing = false; return; }
  popupShowing = true;
  const { title, body, color } = popupQueue.shift();

  const overlay = document.getElementById('teachingOverlay');
  overlay.innerHTML = `
    <div class="teaching-popup" style="border-color:${color}; box-shadow: 0 0 30px ${color}33;">
      <div class="popup-header" style="color:${color}">
        <span class="popup-icon">💡</span>
        <span class="popup-title">${title}</span>
        <button class="popup-close" onclick="closeTeachingPopup()">✕ Close</button>
      </div>
      <div class="popup-body">${body}</div>
      <div style="margin-top:0.75rem;font-size:0.7rem;color:#475569;text-align:right">Click ✕ or outside to close</div>
    </div>
  `;
  overlay.style.display = 'flex';
  // No auto-dismiss — user must close manually
}

function closeTeachingPopup() {
  const overlay = document.getElementById('teachingOverlay');
  overlay.style.display = 'none';
  popupShowing = false;
  // Show next queued popup if any
  if (popupQueue.length > 0) drainPopupQueue();
}

// ════════════════════════════════════════════════════════
//  NARRATION BOX  (bottom status bar)
// ════════════════════════════════════════════════════════
function setNarration(text, type = 'info') {
  const box = document.getElementById('narrationBox');
  const icons = { info: '📖', warn: '⚠️', attack: '💥', success: '✅', scan: '🔍' };
  const colors = { info: '#06b6d4', warn: '#f59e0b', attack: '#ef4444', success: '#22c55e', scan: '#8b5cf6' };
  box.style.borderColor = colors[type] || colors.info;
  box.style.color = colors[type] || colors.info;
  box.innerHTML = `<span style="margin-right:0.5rem">${icons[type]||'📖'}</span>${text}`;
  box.style.display = 'flex';
  box.style.opacity = '1';
}

// ════════════════════════════════════════════════════════
//  PACKET ANIMATION (Enhanced with labels)
// ════════════════════════════════════════════════════════
function animatePacket(type, count = 1, delay = 0, label = '') {
  const container = document.getElementById('packetsContainer');
  const lane = document.getElementById('packetLane');
  const laneWidth = lane.offsetWidth;

  for (let i = 0; i < count; i++) {
    setTimeout(() => {
      const dot = document.createElement('div');
      dot.className = `packet-dot ${type}`;
      const top = randInt(25, 75);
      dot.style.top = `${top}%`;
      dot.style.left = '0px';
      dot.style.position = 'absolute';
      dot.style.zIndex = '20';

      // Add label tooltip on packet
      if (label) {
        const lbl = document.createElement('div');
        lbl.style.cssText = `
          position:absolute; top:-18px; left:50%; transform:translateX(-50%);
          font-size:9px; font-family:'JetBrains Mono',monospace;
          color:#fff; background:rgba(0,0,0,0.7);
          padding:1px 4px; border-radius:3px; white-space:nowrap;
          pointer-events:none;
        `;
        lbl.textContent = label;
        dot.appendChild(lbl);
      }

      container.appendChild(dot);

      let pos = 0;
      const speed = type === 'syn' ? 5 : 3;
      const interval = setInterval(() => {
        pos += speed;
        dot.style.left = pos + 'px';
        if (pos > laneWidth) {
          clearInterval(interval);
          dot.remove();
        }
      }, 16);
    }, delay + i * randInt(60, 180));
  }
}

// ─── Tab Switching ────────────────────────────────────────────
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
  });
});

// ─── Footer Time ─────────────────────────────────────────────
function updateFooterTime() {
  const d = new Date();
  const el = document.getElementById('footerTime');
  if(el) el.textContent = d.toLocaleString();
}
updateFooterTime();
setInterval(updateFooterTime, 1000);

// ════════════════════════════════════════════════════════
//  SETUP TERMINAL
// ════════════════════════════════════════════════════════
const setupOutputMap = {
  'docker network create --subnet=10.0.0.0/24 lab_net': {
    popup: {
      title: 'Step 1: Creating an Isolated Network',
      body: `<b>Docker Bridge Network</b> creates a private virtual switch that only your containers can use.<br><br>
             <code>--subnet=10.0.0.0/24</code> means IPs from 10.0.0.1 – 10.0.0.254 are available.<br><br>
             🔒 No traffic can reach the internet — perfectly safe for attack experiments!`,
      color: '#06b6d4'
    },
    lines: [
      { cls: 'cmd',     text: 'PS C:\\> docker network create --subnet=10.0.0.0/24 lab_net' },
      { cls: 'divider', text: '─────────────────────────────────────────────────────' },
      { cls: 'out',     text: '[+] Creating bridge network: lab_net' },
      { cls: 'out',     text: '    • Driver   : bridge' },
      { cls: 'out',     text: '    • Subnet   : 10.0.0.0/24' },
      { cls: 'out',     text: '    • Gateway  : 10.0.0.1' },
      { cls: 'out',     text: '    • Network ID: 3a8f7d2c9b1e4f5a6b7c8d9e0f1a2b3c4d5e6f7a' },
      { cls: 'success', text: '[✔] Network "lab_net" created successfully.' },
      { cls: 'success', text: '[✔] Containers on lab_net are isolated from the internet.' },
    ]
  },
  'docker run victim_node 10.0.0.8': {
    popup: {
      title: 'Step 2: Launching the Victim Container',
      body: `A <b>Docker container</b> is like a mini virtual machine. The victim runs Ubuntu Linux.<br><br>
             <code>--ip 10.0.0.8</code> assigns a <b>static IP</b> so the attacker always knows where to attack.<br><br>
             🖥️ Think of this as turning on the "target computer" in our lab.`,
      color: '#8b5cf6'
    },
    lines: [
      { cls: 'cmd',     text: 'PS C:\\> docker run -it --name victim_node --network lab_net --ip 10.0.0.8 ubuntu:latest bash' },
      { cls: 'divider', text: '─────────────────────────────────────────────────────' },
      { cls: 'out',     text: '[*] Pulling ubuntu:latest from Docker Hub...' },
      { cls: 'out',     text: '    8a3cdc4d1ad3: Pull complete  [██████████] 29.9MB' },
      { cls: 'out',     text: '    6f94b6b30b3b: Pull complete  [██████████] 1.5kB' },
      { cls: 'out',     text: '    Status: Downloaded newer image for ubuntu:latest' },
      { cls: 'out',     text: '' },
      { cls: 'out',     text: '[*] Starting container victim_node...' },
      { cls: 'out',     text: '    • Name       : victim_node' },
      { cls: 'out',     text: '    • Network    : lab_net  (10.0.0.0/24)' },
      { cls: 'out',     text: '    • IP Address : 10.0.0.8  ← STATIC' },
      { cls: 'success', text: '[✔] victim_node is running.' },
    ]
  },
  'apt install victim': {
    popup: {
      title: 'Step 3: Installing Tools on Victim',
      body: `We install basic networking tools on the victim:<br><br>
             • <code>python3</code> — scripting engine<br>
             • <code>netcat-openbsd</code> — TCP/UDP listener (nc)<br>
             • <code>net-tools</code> — ifconfig, netstat<br>
             • <code>iputils-ping</code> — ICMP ping<br><br>
             🛠️ These let the victim listen on ports and respond to network traffic.`,
      color: '#06b6d4'
    },
    lines: [
      { cls: 'cmd',     text: 'root@victim_node:/# apt update && apt install -y python3 netcat-openbsd net-tools iputils-ping iproute2' },
      { cls: 'divider', text: '─────────────────────────────────────────────────────' },
      { cls: 'out',     text: 'Hit:1 http://archive.ubuntu.com/ubuntu jammy InRelease' },
      { cls: 'out',     text: 'Get:2 http://archive.ubuntu.com/ubuntu jammy-updates InRelease [119 kB]' },
      { cls: 'out',     text: 'Reading package lists... Done' },
      { cls: 'out',     text: 'Building dependency tree... Done' },
      { cls: 'out',     text: '' },
      { cls: 'out',     text: 'Installing: python3 netcat-openbsd net-tools iputils-ping iproute2' },
      { cls: 'out',     text: '  python3 (3.10.12)            [██████████] OK' },
      { cls: 'out',     text: '  netcat-openbsd (1.218-4)     [██████████] OK' },
      { cls: 'out',     text: '  net-tools (1.60+git)         [██████████] OK' },
      { cls: 'success', text: '[✔] All packages installed on victim_node.' },
    ]
  },
  'docker run attacker_node 10.0.0.3': {
    popup: {
      title: 'Step 4: Launching the Attacker Container',
      body: `The attacker needs special privileges to craft <b>raw network packets</b>:<br><br>
             • <code>--cap-add=NET_RAW</code> → allows crafting custom TCP/IP packets from scratch<br>
             • <code>--cap-add=NET_ADMIN</code> → allows manipulating network interfaces<br><br>
             ⚠️ Without NET_RAW, Scapy cannot craft SYN flood packets — this is what makes the attacker dangerous!`,
      color: '#ef4444'
    },
    lines: [
      { cls: 'cmd',     text: 'PS C:\\> docker run -it --name attacker_node --network lab_net --ip 10.0.0.3 --cap-add=NET_RAW --cap-add=NET_ADMIN ubuntu:latest bash' },
      { cls: 'divider', text: '─────────────────────────────────────────────────────' },
      { cls: 'out',     text: '[*] Starting attacker_node with elevated capabilities...' },
      { cls: 'out',     text: '    • Name       : attacker_node' },
      { cls: 'out',     text: '    • Network    : lab_net  (10.0.0.0/24)' },
      { cls: 'out',     text: '    • IP Address : 10.0.0.3  ← STATIC' },
      { cls: 'warn',    text: '    • Cap: NET_RAW   → allows crafting raw packets (SYN flood capability!)' },
      { cls: 'warn',    text: '    • Cap: NET_ADMIN → allows interface config & packet injection' },
      { cls: 'success', text: '[✔] attacker_node is running with raw socket access.' },
    ]
  },
  'apt install attacker': {
    popup: {
      title: 'Step 5: Installing Scapy on Attacker',
      body: `<b>Scapy</b> is a powerful Python library for network packet manipulation:<br><br>
             It lets you <b>craft custom packets from scratch</b> — specifying every field:<br>
             IP source, destination, TCP flags, port numbers, sequence numbers...<br><br>
             🔥 This is the weapon the attacker uses to send SYN flood packets with SPOOFED source IPs!`,
      color: '#ef4444'
    },
    lines: [
      { cls: 'cmd',     text: 'root@attacker_node:/# apt install -y python3 python3-pip python3-venv tcpdump net-tools && pip install scapy' },
      { cls: 'divider', text: '─────────────────────────────────────────────────────' },
      { cls: 'out',     text: 'Installing: python3 python3-pip python3-venv tcpdump net-tools' },
      { cls: 'out',     text: '  python3-pip  (22.0.2)         [██████████] OK' },
      { cls: 'out',     text: '  tcpdump      (4.99.1)         [██████████] OK' },
      { cls: 'out',     text: '' },
      { cls: 'out',     text: 'Collecting scapy' },
      { cls: 'out',     text: '  Downloading scapy-2.5.0-py3-none-any.whl (1.3 MB)' },
      { cls: 'out',     text: '  [████████████████████████████████████████] 1.3/1.3 MB 4.1 MB/s' },
      { cls: 'out',     text: 'Installing collected packages: scapy' },
      { cls: 'success', text: 'Successfully installed scapy-2.5.0' },
      { cls: 'success', text: '[✔] Scapy installed. Raw packet crafting is now possible.' },
    ]
  },
  'nc -lvkp 8080': {
    popup: {
      title: 'Step 6: Starting a TCP Listener on Victim',
      body: `<code>nc -lvkp 8080</code> starts <b>Netcat as a TCP server</b> on port 8080:<br><br>
             • <code>-l</code> → listen mode (wait for connections)<br>
             • <code>-v</code> → verbose (print what's happening)<br>
             • <code>-k</code> → keep alive (accept multiple connections)<br>
             • <code>-p 8080</code> → listen on port 8080<br><br>
             🎯 This is the <b>target port</b> the attacker will scan AND flood!`,
      color: '#22c55e'
    },
    lines: [
      { cls: 'cmd',     text: 'root@victim_node:/# nc -lvkp 8080' },
      { cls: 'divider', text: '─────────────────────────────────────────────────────' },
      { cls: 'out',     text: '[*] Starting TCP listener on port 8080...' },
      { cls: 'out',     text: '    Protocol : TCP' },
      { cls: 'out',     text: '    Bind IP  : 0.0.0.0  (all interfaces)' },
      { cls: 'out',     text: '    Port     : 8080' },
      { cls: 'out',     text: '    Mode     : -k (keep alive — reconnect after disconnect)' },
      { cls: 'success', text: 'Listening on 0.0.0.0 8080' },
      { cls: 'success', text: '[✔] Victim is ready. Waiting for incoming connections...' },
    ]
  },
  'ping 10.0.0.8': {
    popup: {
      title: 'Step 7: Testing Connectivity (ICMP Ping)',
      body: `<b>Ping</b> sends ICMP Echo Request packets and waits for Echo Reply.<br><br>
             If we get a reply → <b>both containers can talk to each other</b> through the Docker bridge.<br><br>
             ✅ <code>ttl=64</code> means 64 hops remaining — normal for local network.<br>
             ✅ <code>time=0.1ms</code> — extremely fast, as expected within a single machine!<br><br>
             Lab is now READY for Phase 1 (Port Scan) and Phase 2 (DoS Attack)!`,
      color: '#22c55e'
    },
    lines: [
      { cls: 'cmd',     text: 'root@attacker_node:/# ping 10.0.0.8 -c 4' },
      { cls: 'divider', text: '─────────────────────────────────────────────────────' },
      { cls: 'out',     text: 'PING 10.0.0.8 (10.0.0.8) 56(84) bytes of data.' },
      { cls: 'success', text: '64 bytes from 10.0.0.8: icmp_seq=1 ttl=64 time=0.12 ms  ✔' },
      { cls: 'success', text: '64 bytes from 10.0.0.8: icmp_seq=2 ttl=64 time=0.09 ms  ✔' },
      { cls: 'success', text: '64 bytes from 10.0.0.8: icmp_seq=3 ttl=64 time=0.08 ms  ✔' },
      { cls: 'success', text: '64 bytes from 10.0.0.8: icmp_seq=4 ttl=64 time=0.11 ms  ✔' },
      { cls: 'out',     text: '' },
      { cls: 'out',     text: '--- 10.0.0.8 ping statistics ---' },
      { cls: 'success', text: '4 packets transmitted, 4 received, 0% packet loss, time 3003ms' },
      { cls: 'success', text: '[✔] Connectivity confirmed. Both nodes can communicate.' },
    ]
  },
};

let setupStepsDone = 0;

async function runSetupCmd(btn) {
  const item = btn.closest('.cmd-item');
  if (item.classList.contains('done') || item.classList.contains('running')) return;

  const cmdKey = item.dataset.cmd;
  const entry  = setupOutputMap[cmdKey] || { lines: [] };
  item.classList.add('running');
  btn.textContent = '⏳ Running';
  btn.classList.add('done');

  // Show teaching popup
  if (entry.popup) {
    showTeachingPopup(entry.popup.title, entry.popup.body, entry.popup.color, 5000);
  }

  const body = document.getElementById('setupTerminalBody');

  for (const line of entry.lines) {
    await sleep(randInt(250, 550));
    const div = document.createElement('div');
    div.className = 'term-line ' + line.cls;
    div.textContent = (line.cls === 'cmd' ? '# ' : '  ') + line.text;
    body.appendChild(div);
    body.scrollTop = body.scrollHeight;
  }

  // Visual effects
  if (cmdKey === 'ping 10.0.0.8') {
    animatePacket('ping', 4, 0, 'ICMP');
    setNarration('ICMP Echo Request packets are flying from attacker (10.0.0.3) → victim (10.0.0.8). Each bounces back as Echo Reply, confirming connectivity.', 'info');
  }
  if (cmdKey === 'docker run victim_node 10.0.0.8') {
    document.getElementById('victimCard').classList.add('active');
    document.getElementById('victimIndicator').classList.add('on');
    state.victimRunning = true;
    setNarration('Victim container is ONLINE at 10.0.0.8. It is now reachable on the lab_net Docker bridge network.', 'success');
  }
  if (cmdKey === 'docker run attacker_node 10.0.0.3') {
    document.getElementById('attackerCard').classList.add('active');
    document.getElementById('attackerIndicator').classList.add('on');
    state.attackerRunning = true;
    setNarration('Attacker container is ONLINE at 10.0.0.3 with NET_RAW capability — it can now craft raw packets!', 'warn');
  }
  if (cmdKey === 'nc -lvkp 8080') {
    state.listenerRunning = true;
    setNarration('Port 8080 is now OPEN on the victim. Netcat is listening — this is the target for our port scan and DoS attack.', 'success');
  }

  item.classList.remove('running');
  item.classList.add('done');
  btn.textContent = '✓ Done';

  setupStepsDone++;
  const pct = Math.round((setupStepsDone / 7) * 100);
  document.getElementById('setupProgress').style.width = pct + '%';
  document.getElementById('setupProgressPct').textContent = `${setupStepsDone} / 7 steps`;

  if (setupStepsDone === 7) {
    setGlobalStatus('Lab Ready', 'done');
    state.networkReady = true;
    const fin = document.createElement('div');
    fin.className = 'term-line success';
    fin.textContent = '✓ Docker lab fully configured! Proceed to Port Scan tab →';
    body.appendChild(fin);
    body.scrollTop = body.scrollHeight;
    setNarration('🎉 Lab is fully set up! Now click the "Port Scan" tab to discover what ports are open on the victim.', 'success');
    showTeachingPopup('Lab is Ready!',
      `Your Docker lab is now fully configured:<br><br>
       <b>attacker_node</b> (10.0.0.3) 💀 ←→ <b>victim_node</b> (10.0.0.8) 🖥️<br><br>
       <b>Phase 1</b>: Use the Port Scan tab to discover open ports on the victim.<br>
       <b>Phase 2</b>: Use the DoS Attack tab to flood the victim with SYN packets.<br><br>
       🎓 Each phase includes live explanations of what's happening!`,
      '#22c55e', 6000);
  }

  updateStats();
}

// ════════════════════════════════════════════════════════
//  PORT SCANNER — Enhanced with step-by-step narration
// ════════════════════════════════════════════════════════
async function startPortScan() {
  if (state.scanning) return;
  state.scanning = true;
  state.openPorts = [];

  const target   = document.getElementById('scanTarget').value.trim() || '10.0.0.8';
  const startP   = parseInt(document.getElementById('scanStart').value) || 8000;
  const endP     = parseInt(document.getElementById('scanEnd').value) || 8100;
  const openPort = 8080;

  const btn  = document.getElementById('startScanBtn');
  btn.disabled = true;
  btn.innerHTML = '<span>🔍 Scanning...</span>';

  setGlobalStatus('Scanning Ports', 'scanning');
  document.getElementById('attackerIndicator').className = 'node-indicator busy';
  document.getElementById('attackerCard').classList.add('active');
  document.getElementById('statPhase').textContent = 'Port Scan';
  document.getElementById('laneLabel').textContent = '🔍 TCP Connect Scan in Progress';

  // Opening narration
  setNarration('🔍 Port Scan started. The attacker is attempting a TCP connection to every port in the range. Open ports respond with SYN-ACK; closed ports send RST.', 'scan');

  showTeachingPopup('How TCP Port Scanning Works',
    `For each port in range ${startP}–${endP}, we:<br><br>
     <b>1.</b> Send a TCP SYN packet → "Hey, are you listening?"<br>
     <b>2. Open port</b>: Victim replies with SYN-ACK → "Yes, I'm here!"<br>
     <b>3. Closed port</b>: Victim replies with RST → "Nothing here."<br>
     <b>4. Filtered port</b>: No reply (firewall dropped it).<br><br>
     We use Python's <code>socket.connect()</code> — a "full connect" scan.`, '#8b5cf6', 7000);

  const body = document.getElementById('scanTerminalBody');
  body.innerHTML = '';
  addTermLine(body, 'prompt', `root@attacker_node:~# python3 port_scan.py ${target} ${startP} ${endP}`);
  await sleep(400);
  addTermLine(body, 'out', `[*] Starting TCP connect scan on ${target}`);
  addTermLine(body, 'out', `[*] Port range: ${startP} – ${endP} (${endP - startP + 1} ports)`);
  addTermLine(body, 'out', `[*] Method: TCP connect() with 100ms timeout`);
  addTermLine(body, 'out', `[*] Reading service names from /etc/services`);
  await sleep(500);
  addTermLine(body, 'out', '');
  addTermLine(body, 'out', 'Scanning: [each dot = closed port] [port# = open port]');
  addTermLine(body, 'out', '');

  const dotLine = document.createElement('div');
  dotLine.className = 'term-line out';
  dotLine.textContent = '';
  body.appendChild(dotLine);

  const totalPorts = endP - startP + 1;
  const msPerPort  = 1800 / totalPorts;

  let lastAnnotation = '';

  for (let p = startP; p <= endP; p++) {
    await sleep(msPerPort);
    if (p === openPort) {
      dotLine.textContent += p + ' ';
      dotLine.style.color = '#22c55e';
      state.openPorts.push(p);
      animatePacket('scan', 1, 0, 'SYN→');

      // Dramatic open port discovery!
      setNarration(`🟢 PORT ${openPort} IS OPEN! The victim replied with TCP SYN-ACK, meaning there's a service listening! Saving to openports.txt...`, 'success');
      showTeachingPopup(`Port ${openPort} is OPEN!`,
        `The victim at 10.0.0.8 responded to our SYN packet on port ${openPort} with a <b>SYN-ACK</b>.<br><br>
         This means a service is listening there — in our case, <b>netcat</b> (<code>nc -lvkp 8080</code>).<br><br>
         📁 Port ${openPort} = <code>http-alt</code> (webcache) — an alternative HTTP port.<br><br>
         ✅ Found 1 open port → saving to <code>openports.txt</code>`, '#22c55e', 5000);
    } else {
      dotLine.textContent += '.';
    }

    // Show progress annotations every 20 ports
    const progress = Math.round(((p - startP + 1) / totalPorts) * 100);
    if (progress === 25 && lastAnnotation !== '25') {
      lastAnnotation = '25';
      addTermLine(body, 'out', `  [25% done — ${p - startP + 1} ports scanned, all closed so far...]`);
      setNarration(`Scanned ${p - startP + 1} ports, all returned TCP RST (closed). Still looking for open ports...`, 'scan');
    } else if (progress === 50 && lastAnnotation !== '50') {
      lastAnnotation = '50';
      addTermLine(body, 'out', `  [50% done — ${p - startP + 1} ports scanned]`);
    } else if (progress === 75 && lastAnnotation !== '75') {
      lastAnnotation = '75';
      addTermLine(body, 'out', `  [75% done — scan almost complete]`);
    }

    body.scrollTop = body.scrollHeight;
    state.packetsSent++;
    updateStats();
  }

  await sleep(400);
  addTermLine(body, 'out', '');
  addTermLine(body, 'out', '══════════════════════ RESULTS ══════════════════════');
  addTermLine(body, 'out', `Scanned: ${target} (${totalPorts} ports)`);
  addTermLine(body, 'out', `Open ports:`);
  addTermLine(body, 'success', `  ${openPort}/tcp   OPEN   http-alt (webcache) ← netcat listener`);
  addTermLine(body, 'out', `Closed ports: ${totalPorts - 1} (TCP RST received)`);
  addTermLine(body, 'success', `Results saved → openports.txt`);

  // Show open ports panel
  const panel = document.getElementById('openPortsPanel');
  panel.style.display = 'block';
  document.getElementById('openPortsList').innerHTML = `
    <div class="port-entry">
      <span class="port-num">${openPort}</span>
      <span class="port-svc">http-alt &nbsp;${openPort}/tcp &nbsp;webcache</span>
    </div>
  `;

  document.getElementById('statPorts').textContent = state.openPorts.length;
  document.getElementById('statLoad').textContent = 'Normal';
  document.getElementById('attackerIndicator').className = 'node-indicator on';
  document.getElementById('laneLabel').textContent = '✅ Scan Complete — Port 8080 Found';
  setGlobalStatus('Scan Complete', 'done');
  setNarration(`✅ Scan complete! Found 1 open port: 8080/tcp. The attacker now knows where to attack. Click the "DoS Attack" tab to flood this port!`, 'success');
  state.scanning = false;
  btn.disabled = false;
  btn.innerHTML = '<span>🔍 Start Port Scan</span>';
}

function resetScan() {
  state.openPorts = [];
  state.packetsSent = 0;
  const body = document.getElementById('scanTerminalBody');
  body.innerHTML = '<div class="term-line prompt">root@attacker_node:~# <span class="cursor">█</span></div>';
  document.getElementById('openPortsPanel').style.display = 'none';
  document.getElementById('statPorts').textContent = '0';
  document.getElementById('statPackets').textContent = '0';
  document.getElementById('laneLabel').textContent = 'Isolated Docker Bridge';
  setNarration('Scan reset. Configure the scanner and click Start Port Scan.', 'info');
}

// ════════════════════════════════════════════════════════
//  SYN FLOOD DoS ATTACK — Enhanced with live explanations
// ════════════════════════════════════════════════════════
async function startDoS() {
  if (state.attacking) return;
  state.attacking = true;

  const srcIP  = document.getElementById('dosSrc').value.trim()  || '10.0.0.99';
  const dstIP  = document.getElementById('dosDest').value.trim() || '10.0.0.8';
  const port   = parseInt(document.getElementById('dosPort').value) || 8080;
  const count  = parseInt(document.getElementById('dosCount').value) || 50;

  const btn = document.getElementById('startDosBtn');
  btn.disabled = true;
  btn.innerHTML = '<span>💥 Attacking...</span>';

  setGlobalStatus('DoS Attack Running', 'attack');
  document.getElementById('statPhase').textContent  = 'SYN Flood';
  document.getElementById('statLoad').textContent   = 'Under Attack!';
  document.getElementById('attackerIndicator').className = 'node-indicator attack';
  document.getElementById('victimIndicator').className   = 'node-indicator attack';
  document.getElementById('victimCard').classList.add('stressed');
  document.getElementById('attackerCard').classList.add('active');
  document.getElementById('laneLabel').textContent = '⚠ SYN Flood in Progress';

  // Show packet breakdown
  document.getElementById('pktSrc').textContent   = srcIP;
  document.getElementById('pktDport').textContent = port;
  document.getElementById('packetBreakdown').style.display = 'block';

  // Opening teaching popup
  showTeachingPopup('How a SYN Flood Attack Works',
    `<b>Normal TCP Connection:</b><br>
     1. Client → SYN<br>2. Server → SYN-ACK (allocates slot)<br>3. Client → ACK ✅<br><br>
     <b>SYN Flood Attack:</b><br>
     1. Attacker → SYN (with FAKE source IP: ${srcIP})<br>
     2. Server → SYN-ACK (to fake IP — nobody there!)<br>
     3. ACK never comes → slot stays HALF-OPEN!<br><br>
     😈 Repeat 50x → connection table fills up → real users can't connect!`, '#ef4444', 7000);

  setNarration(`💥 SYN Flood started! Sending ${count} TCP SYN packets to ${dstIP}:${port} with spoofed source IP ${srcIP}. Each packet leaves a half-open connection slot on the victim.`, 'attack');

  const body = document.getElementById('dosTerminalBody');
  body.innerHTML = '';
  addTermLine(body, 'prompt', `root@attacker_node:~# python3 DoS5.py ${srcIP} ${dstIP} ${port} ${count}`);
  await sleep(400);
  addTermLine(body, 'warn', `[!] Importing Scapy for raw packet crafting...`);
  await sleep(300);
  addTermLine(body, 'out', `[*] Packet structure:`);
  addTermLine(body, 'out', `    IP(src="${srcIP}", dst="${dstIP}") / TCP(flags="S", sport=RandShort(), dport=${port})`);
  await sleep(400);
  addTermLine(body, 'warn', `[!] Sending ${count} SYN packets from spoofed IP ${srcIP} → ${dstIP}:${port}`);
  await sleep(300);
  addTermLine(body, 'out', `    Note: Source IP ${srcIP} is FAKE — victim's SYN-ACK goes nowhere!`);
  addTermLine(body, 'out', `    Each SYN reserves a slot in victim's connection table (~${Math.round(count * 0.2)}KB each)`);
  await sleep(500);
  addTermLine(body, 'out', '');
  addTermLine(body, 'out', '─── Attack in progress ───');

  const msPerPkt    = 2200 / count;
  const batchSize   = Math.max(1, Math.floor(count / 8));
  const progressBar = document.getElementById('dosProgressBar');
  const meterPct    = document.getElementById('meterPct');
  const meterStatus = document.getElementById('meterStatus');

  for (let i = 0; i < count; i++) {
    await sleep(msPerPkt);
    const sport = randPort();
    document.getElementById('pktSport').textContent = sport;

    if (i % batchSize === 0) {
      const pct = Math.round(((i + 1) / count) * 100);
      const line = document.createElement('div');
      line.className = 'term-line syn';

      let statusNote = '';
      if (pct < 30) statusNote = '← connection table filling';
      else if (pct < 60) statusNote = '← half-open slots accumulating!';
      else if (pct < 85) statusNote = '← table nearly full!';
      else statusNote = '← TABLE EXHAUSTED!';

      line.textContent = `  [PKT ${String(i+1).padStart(3,'0')}/${count}] SYN → ${dstIP}:${port} | sport=${sport} | ip.src=${srcIP} ${statusNote}`;
      body.appendChild(line);
      body.scrollTop = body.scrollHeight;
    }

    // Animate packets (with labels)
    if (i % 3 === 0) animatePacket('syn', 1, 0, 'SYN');

    state.packetsSent++;
    updateStats();

    const pct = Math.round(((i + 1) / count) * 100);
    progressBar.style.width = pct + '%';
    meterPct.textContent = pct + '%';

    if (pct < 30) {
      meterStatus.textContent = '🟡 Victim: Connection table filling... (Normal service still possible)';
      meterStatus.className = 'meter-status';
      if (i === Math.floor(count * 0.25)) {
        setNarration(`🟡 25% complete. Victim's connection table is filling with half-open TCP slots. Normal users can still connect, but performance is degrading.`, 'warn');
      }
    } else if (pct < 65) {
      meterStatus.textContent = '🔴 Victim: Half-open connections accumulating! Service degrading...';
      meterStatus.className = 'meter-status stressed';
      if (i === Math.floor(count * 0.5)) {
        setNarration(`🔴 50% — The victim's backlog queue is half full! Each SYN-ACK the victim sends goes to the fake IP ${srcIP}... nobody responds... slots stay HALF-OPEN for 75 seconds!`, 'attack');
        showTeachingPopup('Connection Table Half Full!',
          `The victim keeps half-open connection slots for 75 seconds waiting for ACK.<br><br>
           With spoofed source IP <code>${srcIP}</code>, the ACK will never come.<br><br>
           <b>Backlog queue</b> = fixed-size buffer. When it's full → new connections are DROPPED.<br><br>
           This is exactly how SYN Flood causes Denial of Service!`, '#ef4444', 5500);
      }
    } else {
      meterStatus.textContent = '💀 Victim: Connection table EXHAUSTED! New connections DROPPED!';
      meterStatus.className = 'meter-status stressed';
      if (i === Math.floor(count * 0.85)) {
        setNarration(`💀 Connection table is EXHAUSTED! The victim can no longer accept new connections. Real users are denied service — attack successful!`, 'attack');
      }
    }
  }

  await sleep(400);
  addTermLine(body, 'success', ``);
  addTermLine(body, 'success', `══════════════════════ ATTACK RESULTS ══════════════════════`);
  addTermLine(body, 'success', `[+] Total SYN packets sent    : ${count}`);
  addTermLine(body, 'warn',    `[!] ACK responses received    : 0  (spoofed IP — replies go nowhere)`);
  addTermLine(body, 'warn',    `[!] Half-open connections left: ~${count} (stay open for 75s)`);
  addTermLine(body, 'warn',    `[!] Victim connection table   : FLOODED`);
  addTermLine(body, 'success', `[+] Denial of Service achieved successfully.`);

  document.getElementById('statLoad').textContent = 'Flooded!';
  document.getElementById('laneLabel').textContent = '💀 DoS Complete — Connection Table Exhausted';
  setGlobalStatus('Attack Complete', 'done');

  showTeachingPopup('DoS Attack Complete!',
    `<b>What just happened:</b><br>
     We sent ${count} SYN packets with fake source IP <code>${srcIP}</code>.<br><br>
     The victim allocated ${count} half-open connection slots — none of them will ever be closed because the ACK never arrives!<br><br>
     <b>Defense:</b> SYN Cookies, rate limiting, or firewall rules to limit half-open connections per IP.<br><br>
     ✅ Go to Packet Capture tab to see the SYN flood in tcpdump!`, '#22c55e', 7000);
  setNarration(`✅ DoS attack done! Check the Packet Capture tab to see all the SYN packets in tcpdump output — no ACK packets anywhere!`, 'success');

  state.attacking = false;
  btn.disabled = false;
  btn.innerHTML = '<span>💥 Launch SYN Flood</span>';
  document.getElementById('attackerIndicator').className = 'node-indicator on';
  document.getElementById('victimIndicator').className   = 'node-indicator busy';
}

function resetDoS() {
  state.attacking = false;
  state.packetsSent = 0;
  const body = document.getElementById('dosTerminalBody');
  body.innerHTML = '<div class="term-line prompt">root@attacker_node:~# <span class="cursor">█</span></div>';
  document.getElementById('dosProgressBar').style.width = '0%';
  document.getElementById('meterPct').textContent = '0%';
  document.getElementById('meterStatus').textContent = 'Victim: Normal Operation';
  document.getElementById('meterStatus').className = 'meter-status';
  document.getElementById('packetBreakdown').style.display = 'none';
  document.getElementById('victimCard').classList.remove('stressed');
  document.getElementById('victimIndicator').className = 'node-indicator on';
  document.getElementById('attackerIndicator').className = 'node-indicator on';
  document.getElementById('statPhase').textContent = 'Idle';
  document.getElementById('statLoad').textContent = 'Normal';
  document.getElementById('laneLabel').textContent = 'Isolated Docker Bridge';
  document.getElementById('startDosBtn').disabled = false;
  document.getElementById('startDosBtn').innerHTML = '<span>💥 Launch SYN Flood</span>';
  setGlobalStatus('Ready', 'idle');
  setNarration('DoS reset. Configure the attack parameters and click Launch SYN Flood.', 'info');
  updateStats();
}

// ════════════════════════════════════════════════════════
//  PACKET CAPTURE SIMULATOR — Enhanced with explanation
// ════════════════════════════════════════════════════════
async function startCapture() {
  if (state.captureRunning) return;
  state.captureRunning = true;

  const iface  = document.getElementById('captureIface').value;
  const host   = document.getElementById('captureHost').value.trim() || '10.0.0.8';
  const cnt    = parseInt(document.getElementById('captureCount').value) || 20;
  const isDoS  = state.packetsSent > 40;

  document.getElementById('tcpdumpCmd').innerHTML =
    `<span>$</span> <code>tcpdump -vvv -nn -i ${iface} host ${host} -s 1514 -S -X -c ${cnt}</code>`;

  showTeachingPopup('Reading tcpdump Output',
    `tcpdump captures raw network packets. Each row shows:<br><br>
     • <b>#</b> — packet sequence number<br>
     • <b>Timestamp</b> — time the packet arrived (HH:MM:SS.microseconds)<br>
     • <b>Src IP:Port</b> → <b>Dst IP:Port</b> — who sent to whom<br>
     • <b>Flags</b>: [S]=SYN, [S.]=SYN-ACK, [A]=ACK, [R]=RST<br>
     • <b>Seq</b> — TCP sequence number<br><br>
     🔴 Notice: ALL packets have flag [S] (SYN only) — NO [A] (ACK) responses!<br>
     That's the signature of a SYN Flood attack!`, '#06b6d4', 9000);

  setNarration(`📡 tcpdump is capturing packets on interface ${iface}. Watch for [S] SYN packets with SPOOFED source IPs — that's the attack traffic!`, 'scan');

  const tbody = document.getElementById('captureTableBody');
  tbody.innerHTML = '';

  for (let i = 1; i <= cnt; i++) {
    await sleep(randInt(100, 220));

    const isSyn = (Math.random() < 0.72 && isDoS) || (Math.random() < 0.12);
    const sport = randPort();
    const seq   = randSeq();
    const srcIP = isSyn ? `10.0.0.${randInt(50,120)}` : '10.0.0.3';
    const flags = isSyn ? '[S]' : (Math.random() < 0.5 ? '[S.]' : '[A]');
    const info  = isSyn
      ? `SYN flood packet — half-open, ACK will never arrive (src IP is SPOOFED)`
      : flags === '[S.]' ? `SYN-ACK — victim responding to connection attempt`
      : `ACK — completing a real TCP handshake`;

    const row = document.createElement('tr');
    row.className = isSyn ? 'syn-row' : 'normal-row';

    // Add a badge for interesting packets
    let badge = '';
    if (isSyn) badge = '<span style="background:#ef444422;color:#ef4444;border:1px solid #ef4444;border-radius:4px;padding:1px 5px;font-size:10px;margin-left:4px">SPOOFED</span>';
    else if (flags === '[S.]') badge = '<span style="background:#22c55e22;color:#22c55e;border:1px solid #22c55e;border-radius:4px;padding:1px 5px;font-size:10px;margin-left:4px">LEGIT</span>';

    row.innerHTML = `
      <td>${i}</td>
      <td>${nowStr()}</td>
      <td>${srcIP}:${sport}${isSyn ? ' <span style="color:#ef4444;font-size:10px">(fake!)</span>' : ''}</td>
      <td style="color:var(--text-muted)">→</td>
      <td>${host}:8080</td>
      <td style="color:var(--accent-blue)">TCP</td>
      <td style="color:${isSyn ? '#ef4444' : '#22c55e'};font-weight:700">${flags}</td>
      <td>${seq}</td>
      <td>0</td>
      <td style="color:var(--text-secondary);max-width:200px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${info}${badge}</td>
    `;
    tbody.appendChild(row);
    tbody.parentElement.scrollTop = tbody.parentElement.scrollHeight;
  }

  // Summary annotation
  const synCount = tbody.querySelectorAll('.syn-row').length;
  const ackCount = cnt - synCount;
  setNarration(`📋 Capture complete! ${synCount} SYN packets (attack traffic with spoofed IPs) and ${ackCount} normal packets. Notice there are ZERO ACK completions for the SYN flood packets — they stay half-open!`, 'info');

  state.captureRunning = false;
}

function resetCapture() {
  document.getElementById('captureTableBody').innerHTML =
    '<tr class="empty-row"><td colspan="10">No packets captured yet. Click ▶ Capture.</td></tr>';
  state.captureRunning = false;
  setNarration('Capture cleared. Select interface/filter and click Capture.', 'info');
}

// Update tcpdump command live
document.getElementById('captureIface').addEventListener('change', updateTcpDumpCmd);
document.getElementById('captureHost').addEventListener('input', updateTcpDumpCmd);
document.getElementById('captureCount').addEventListener('input', updateTcpDumpCmd);

function updateTcpDumpCmd() {
  const iface = document.getElementById('captureIface').value;
  const host  = document.getElementById('captureHost').value.trim() || '10.0.0.8';
  const cnt   = document.getElementById('captureCount').value || 20;
  document.getElementById('tcpdumpCmd').innerHTML =
    `<span>$</span> <code>tcpdump -vvv -nn -i ${iface} host ${host} -s 1514 -S -X -c ${cnt}</code>`;
}

// ─── Init narration on load ────────────────────────────────────
setNarration('Welcome! Click the ▶ Run buttons in the Setup tab to build the Docker lab step-by-step. Each step will explain what\'s happening!', 'info');
