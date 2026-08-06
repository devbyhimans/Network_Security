/* ════════════════════════════════════════════════════════
   Experiment 16 – Docker Network Security Lab
   Interactive Simulation JavaScript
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
  capturePackets: [],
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
  document.getElementById('footerTime').textContent = d.toLocaleString();
}
updateFooterTime();
setInterval(updateFooterTime, 1000);

// ════════════════════════════════════════════════════════
//  PACKET ANIMATION
// ════════════════════════════════════════════════════════
function animatePacket(type, count = 1, delay = 0) {
  const container = document.getElementById('packetsContainer');
  const lane = document.getElementById('packetLane');
  const laneWidth = lane.offsetWidth;

  for (let i = 0; i < count; i++) {
    setTimeout(() => {
      const dot = document.createElement('div');
      dot.className = `packet-dot ${type}`;
      const top = randInt(20, 80);
      dot.style.top = `${top}%`;
      dot.style.left = '0px';
      container.appendChild(dot);

      let pos = 0;
      const speed = type === 'syn' ? 4 : 3;
      const interval = setInterval(() => {
        pos += speed;
        dot.style.left = pos + 'px';
        if (pos > laneWidth) {
          clearInterval(interval);
          dot.remove();
        }
      }, 16);
    }, delay + i * randInt(80, 200));
  }
}

// ════════════════════════════════════════════════════════
//  SETUP TERMINAL
// ════════════════════════════════════════════════════════
const setupOutputMap = {
  'docker network create --subnet=10.0.0.0/24 lab_net': [
    { cls: 'cmd',     text: 'PS C:\\> docker network create --subnet=10.0.0.0/24 lab_net' },
    { cls: 'divider', text: '─────────────────────────────────────────────────────' },
    { cls: 'out',     text: '[+] Creating bridge network: lab_net' },
    { cls: 'out',     text: '    • Driver   : bridge' },
    { cls: 'out',     text: '    • Subnet   : 10.0.0.0/24' },
    { cls: 'out',     text: '    • Gateway  : 10.0.0.1' },
    { cls: 'out',     text: '    • Network ID: 3a8f7d2c9b1e4f5a6b7c8d9e0f1a2b3c4d5e6f7a' },
    { cls: 'success', text: '[✔] Network "lab_net" created successfully.' },
    { cls: 'success', text: '[✔] Containers on lab_net will be isolated from the internet.' },
  ],
  'docker run victim_node 10.0.0.8': [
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
    { cls: 'out',     text: '    • IP Address : 10.0.0.8  (static)' },
    { cls: 'out',     text: '    • Hostname   : victim_node' },
    { cls: 'success', text: '[✔] victim_node is running.' },
  ],
  'apt install victim': [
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
    { cls: 'out',     text: '  iputils-ping (3:20211215)    [██████████] OK' },
    { cls: 'out',     text: '  iproute2 (5.15.0-1ubuntu2)  [██████████] OK' },
    { cls: 'success', text: '[✔] All packages installed on victim_node.' },
    { cls: 'success', text: '[✔] Victim node is ready for the experiment.' },
  ],
  'docker run attacker_node 10.0.0.3': [
    { cls: 'cmd',     text: 'PS C:\\> docker run -it --name attacker_node --network lab_net --ip 10.0.0.3 --cap-add=NET_RAW --cap-add=NET_ADMIN ubuntu:latest bash' },
    { cls: 'divider', text: '─────────────────────────────────────────────────────' },
    { cls: 'out',     text: '[*] Starting attacker_node with elevated capabilities...' },
    { cls: 'out',     text: '    • Name       : attacker_node' },
    { cls: 'out',     text: '    • Network    : lab_net  (10.0.0.0/24)' },
    { cls: 'out',     text: '    • IP Address : 10.0.0.3  (static)' },
    { cls: 'warn',    text: '    • Cap: NET_RAW   → allows crafting raw packets (needed for Scapy SYN flood)' },
    { cls: 'warn',    text: '    • Cap: NET_ADMIN → allows interface config & packet injection' },
    { cls: 'success', text: '[✔] attacker_node is running with raw socket access.' },
  ],
  'apt install attacker': [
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
    { cls: 'success', text: '[✔] Scapy installed. Packet crafting ready.' },
    { cls: 'success', text: '[✔] Attacker node fully configured.' },
  ],
  'nc -lvkp 8080': [
    { cls: 'cmd',     text: 'root@victim_node:/# nc -lvkp 8080' },
    { cls: 'divider', text: '─────────────────────────────────────────────────────' },
    { cls: 'out',     text: '[*] Starting TCP listener on port 8080...' },
    { cls: 'out',     text: '    Protocol : TCP' },
    { cls: 'out',     text: '    Bind IP  : 0.0.0.0  (all interfaces)' },
    { cls: 'out',     text: '    Port     : 8080' },
    { cls: 'out',     text: '    Mode     : -k (keep alive — reconnect after disconnect)' },
    { cls: 'success', text: 'Listening on 0.0.0.0 8080' },
    { cls: 'success', text: '[✔] Victim is ready. Waiting for incoming connections...' },
  ],
  'ping 10.0.0.8': [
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
    { cls: 'success', text: 'rtt min/avg/max/mdev = 0.082/0.100/0.122/0.014 ms' },
    { cls: 'success', text: '[✔] Connectivity confirmed. Both nodes can communicate.' },
  ],
};

let setupStepsDone = 0;
let setupOutputData = {
  'docker network create --subnet=10.0.0.0/24 lab_net': { steps: 2, node: 'both' },
  'docker run victim_node 10.0.0.8':   { steps: 3, node: 'victim' },
  'apt install victim':                 { steps: 3, node: 'victim' },
  'docker run attacker_node 10.0.0.3': { steps: 3, node: 'attacker' },
  'apt install attacker':               { steps: 4, node: 'attacker' },
  'nc -lvkp 8080':                      { steps: 2, node: 'victim' },
  'ping 10.0.0.8':                      { steps: 6, node: 'attacker' },
};

async function runSetupCmd(btn) {
  const item = btn.closest('.cmd-item');
  if (item.classList.contains('done') || item.classList.contains('running')) return;
  
  const cmdKey = item.dataset.cmd;
  const lines = setupOutputMap[cmdKey] || [];
  item.classList.add('running');
  btn.textContent = '⏳ Running';
  btn.classList.add('done');
  
  const body = document.getElementById('setupTerminalBody');

  for (const line of lines) {
    await sleep(randInt(300, 700));
    const div = document.createElement('div');
    div.className = 'term-line ' + line.cls;
    div.textContent = (line.cls === 'cmd' ? '# ' : '  ') + line.text;
    body.appendChild(div);
    body.scrollTop = body.scrollHeight;
  }

  // Animate packets for ping or network setup
  if (cmdKey === 'ping 10.0.0.8') animatePacket('ping', 4, 0);
  if (cmdKey === 'docker run victim_node 10.0.0.8') {
    document.getElementById('victimCard').classList.add('active');
    document.getElementById('victimIndicator').classList.add('on');
  }
  if (cmdKey === 'docker run attacker_node 10.0.0.3') {
    document.getElementById('attackerCard').classList.add('active');
    document.getElementById('attackerIndicator').classList.add('on');
  }
  if (cmdKey === 'nc -lvkp 8080') {
    state.listenerRunning = true;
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
    fin.textContent = '✓ Docker lab fully configured and connectivity verified!';
    body.appendChild(fin);
    body.scrollTop = body.scrollHeight;
  }

  updateStats();
}

// ════════════════════════════════════════════════════════
//  PORT SCANNER
// ════════════════════════════════════════════════════════
async function startPortScan() {
  if (state.scanning) return;
  state.scanning = true;
  state.openPorts = [];

  const target   = document.getElementById('scanTarget').value.trim() || '10.0.0.8';
  const startP   = parseInt(document.getElementById('scanStart').value) || 8000;
  const endP     = parseInt(document.getElementById('scanEnd').value) || 8100;
  const openPort = 8080; // The port that is actually open

  const btn  = document.getElementById('startScanBtn');
  btn.disabled = true;
  btn.innerHTML = '<span>🔍 Scanning...</span>';

  setGlobalStatus('Scanning Ports', 'scanning');
  document.getElementById('attackerIndicator').classList.remove('on');
  document.getElementById('attackerIndicator').classList.add('busy');
  document.getElementById('attackerCard').classList.add('active');
  document.getElementById('statPhase').textContent = 'Port Scan';

  const body = document.getElementById('scanTerminalBody');
  body.innerHTML = '';
  addTermLine(body, 'prompt', `root@attacker_node:~# python3 port_scan.py ${target} ${startP} ${endP}`);
  await sleep(400);
  addTermLine(body, 'out', `Scanning ${target} from port ${startP} to ${endP}`);
  await sleep(300);

  const dotLine = document.createElement('div');
  dotLine.className = 'term-line out';
  dotLine.textContent = '';
  body.appendChild(dotLine);

  const totalPorts = endP - startP + 1;
  const msPerPort  = 1800 / totalPorts;    // total scan ~1.8s

  for (let p = startP; p <= endP; p++) {
    await sleep(msPerPort);
    if (p === openPort) {
      dotLine.textContent += p + ' ';
      dotLine.style.color = '#06b6d4';
      state.openPorts.push(p);
      animatePacket('scan', 1, 0);
    } else {
      dotLine.textContent += '.';
    }
    body.scrollTop = body.scrollHeight;
    state.packetsSent++;
    updateStats();
  }

  await sleep(400);
  addTermLine(body, 'out', '');
  addTermLine(body, 'out', 'Open ports:');
  addTermLine(body, 'port-open', `  ${openPort} : http-alt ${openPort}/tcp webcache`);
  addTermLine(body, 'success', 'Results saved to openports.txt');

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
  setGlobalStatus('Scan Complete', 'done');
  state.scanning = false;
  btn.disabled = false;
  btn.innerHTML = '<span>🔍 Start Port Scan</span>';
  document.getElementById('scanTarget').value = target;
}

function resetScan() {
  state.openPorts = [];
  state.packetsSent = 0;
  const body = document.getElementById('scanTerminalBody');
  body.innerHTML = '<div class="term-line prompt">root@attacker_node:~# <span class="cursor">█</span></div>';
  document.getElementById('openPortsPanel').style.display = 'none';
  document.getElementById('statPorts').textContent = '0';
  document.getElementById('statPackets').textContent = '0';
}

// ════════════════════════════════════════════════════════
//  SYN FLOOD DoS ATTACK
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

  const body = document.getElementById('dosTerminalBody');
  body.innerHTML = '';
  addTermLine(body, 'prompt', `root@attacker_node:~# python3 DoS5.py ${srcIP} ${dstIP} ${port} ${count}`);
  await sleep(400);
  addTermLine(body, 'warn', `Sending ${count} SYN packets from ${srcIP} to ${dstIP}:${port}`);
  await sleep(300);

  const msPerPkt    = 2200 / count;
  const batchSize   = Math.max(1, Math.floor(count / 10));
  const progressBar = document.getElementById('dosProgressBar');
  const meterPct    = document.getElementById('meterPct');
  const meterStatus = document.getElementById('meterStatus');

  // Flood packets
  for (let i = 0; i < count; i++) {
    await sleep(msPerPkt);
    const sport = randPort();
    document.getElementById('pktSport').textContent = sport;

    if (i % batchSize === 0) {
      const line = document.createElement('div');
      line.className = 'term-line syn';
      line.textContent = `  Sent ${i + 1} packets... [sport=${sport}]`;
      body.appendChild(line);
      body.scrollTop = body.scrollHeight;
    }

    // Animate packets (batched)
    if (i % 3 === 0) animatePacket('syn', 1, 0);

    state.packetsSent++;
    updateStats();

    const pct = Math.round(((i + 1) / count) * 100);
    progressBar.style.width = pct + '%';
    meterPct.textContent = pct + '%';

    if (pct < 40) {
      meterStatus.textContent = 'Victim: Connection table filling...';
      meterStatus.className = 'meter-status';
    } else if (pct < 75) {
      meterStatus.textContent = '⚠ Victim: Half-open connections accumulating!';
      meterStatus.className = 'meter-status stressed';
    } else {
      meterStatus.textContent = '🔴 Victim: Connection table nearly exhausted!';
      meterStatus.className = 'meter-status stressed';
    }
  }

  await sleep(400);
  addTermLine(body, 'success', `\nDone! Sent ${count} packets.`);
  addTermLine(body, 'warn', `Victim's connection table was flooded with half-open TCP connections.`);
  addTermLine(body, 'warn', `No ACK received → SYN Flood successful.`);

  document.getElementById('statLoad').textContent = 'Flooded';
  setGlobalStatus('Attack Complete', 'done');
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
  document.getElementById('startDosBtn').disabled = false;
  document.getElementById('startDosBtn').innerHTML = '<span>💥 Launch SYN Flood</span>';
  setGlobalStatus('Ready', 'idle');
  updateStats();
}

// ════════════════════════════════════════════════════════
//  PACKET CAPTURE SIMULATOR
// ════════════════════════════════════════════════════════
const TCP_FLAGS = {
  SYN: '[S]', ACK: '[A]', 'SYN-ACK': '[S.]', 'RST': '[R]', 'FIN': '[F]', 'PSH-ACK': '[PA]',
};

async function startCapture() {
  if (state.captureRunning) return;
  state.captureRunning = true;

  const iface  = document.getElementById('captureIface').value;
  const host   = document.getElementById('captureHost').value.trim() || '10.0.0.8';
  const cnt    = parseInt(document.getElementById('captureCount').value) || 20;
  const isDoS  = document.getElementById('tab-dos').style.display !== 'none' || state.packetsSent > 40;

  document.getElementById('tcpdumpCmd').innerHTML =
    `<span>$</span> <code>tcpdump -vvv -nn -i ${iface} host ${host} -s 1514 -S -X -c ${cnt}</code>`;

  const tbody = document.getElementById('captureTableBody');
  tbody.innerHTML = '';

  for (let i = 1; i <= cnt; i++) {
    await sleep(randInt(120, 280));

    const isSyn = (Math.random() < 0.7 && state.packetsSent > 40) || (Math.random() < 0.15);
    const sport = randPort();
    const seq   = randSeq();
    const srcIP = isSyn ? `10.0.0.${randInt(50,120)}` : '10.0.0.3';
    const flags = isSyn ? '[S]' : (Math.random() < 0.5 ? '[S.]' : '[A]');
    const info  = isSyn
      ? `SYN packet (half-open, no ACK expected)`
      : `TCP handshake segment`;

    const row = document.createElement('tr');
    row.className = isSyn ? 'syn-row' : 'normal-row';
    row.innerHTML = `
      <td>${i}</td>
      <td>${nowStr()}</td>
      <td>${srcIP}:${sport}</td>
      <td style="color:var(--text-muted)">→</td>
      <td>${host}:8080</td>
      <td style="color:var(--accent-blue)">TCP</td>
      <td>${flags}</td>
      <td>${seq}</td>
      <td>0</td>
      <td style="color:var(--text-secondary);max-width:180px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${info}</td>
    `;
    tbody.appendChild(row);
    tbody.parentElement.scrollTop = tbody.parentElement.scrollHeight;
  }

  state.captureRunning = false;
}

function resetCapture() {
  document.getElementById('captureTableBody').innerHTML =
    '<tr class="empty-row"><td colspan="10">No packets captured yet. Click ▶ Capture.</td></tr>';
  state.captureRunning = false;
}

// ════════════════════════════════════════════════════════
//  UTILITY
// ════════════════════════════════════════════════════════
function addTermLine(parent, cls, text) {
  const d = document.createElement('div');
  d.className = 'term-line ' + cls;
  d.textContent = text;
  parent.appendChild(d);
  parent.scrollTop = parent.scrollHeight;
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

// ─── Background idle pulse on nodes ──────────────────────
setInterval(() => {
  const ac = document.getElementById('attackerCard');
  const vc = document.getElementById('victimCard');
  if (!state.scanning && !state.attacking) {
    // subtle pulse on network diagram
  }
}, 3000);
