'use strict';

const sleep = ms => new Promise(r => setTimeout(r, ms));
const $ = id => document.getElementById(id);

let setupDone = 0; const SETUP_TOTAL = 5;
let wormRunning = false;
let captureRunning = false;
let packetCount = 0;
let infectedCount = 0;

function updateClock() { const el = $('footerTime'); if (el) el.textContent = new Date().toLocaleTimeString(); }
setInterval(updateClock, 1000); updateClock();

document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    btn.classList.add('active');
    $('tab-' + btn.dataset.tab).classList.add('active');
  });
});

function animatePacket(type) {
  const lane = $('packetsContainer'); if (!lane) return;
  const dot = document.createElement('div');
  dot.className = 'packet-dot ' + type;
  dot.style.left = '0px'; lane.appendChild(dot);
  const w = lane.offsetWidth - 14; let pos = 0;
  const iv = setInterval(() => { pos += 6; dot.style.left = pos + 'px'; if (pos >= w) { clearInterval(iv); dot.remove(); } }, 20);
  packetCount++;
  const s = $('statPackets'); if (s) s.textContent = packetCount;
}

function setStatus(text, cls) {
  const dot = document.querySelector('.status-dot'); const tx = $('statusText');
  if (dot) dot.className = 'status-dot ' + cls;
  if (tx) tx.textContent = text;
}

const POPUPS = {
  create_network: { icon: '🌐', title: 'Docker Bridge Network', body: 'Isolates worm traffic from the real internet. The worm operates only within <b>lab_net (10.0.0.0/24)</b>.' },
  launch_worm:   { icon: '🦠', title: 'Worm Origin Node', body: 'This Ubuntu container runs <code>AbraWorm.py</code>. It continuously loops scanning random IPs via SSH.' },
  launch_victim: { icon: '💻', title: 'SSH Victim Node', body: 'Runs an OpenSSH server on port 22. Contains files with the string <code>abracadabra</code> that the worm will search for.' },
  install_tools: { icon: '🔧', title: 'Paramiko + SCP', body: '<b>Paramiko</b> is a Python SSH library that enables programmatic SSH login and command execution. <b>scp</b> wraps it for file transfers.' },
  plant_files:   { icon: '📂', title: 'Plant Target Files', body: 'We create files containing the string <code>abracadabra</code> — the worm\'s search keyword. In a real scenario, these simulate sensitive documents.' },
};

window.closeTeachingPopup = function() { const ov = $('teachingOverlay'); if (ov) ov.style.display = 'none'; };
function showTeachingPopup(key) {
  const p = POPUPS[key]; if (!p) return;
  const ov = $('teachingOverlay'); if (!ov) return;
  ov.innerHTML = `<div class="teaching-popup"><div class="popup-header"><span class="popup-icon">${p.icon}</span><span class="popup-title">${p.title}</span><button class="popup-close" onclick="closeTeachingPopup()">✕ Close</button></div><div class="popup-body">${p.body}</div></div>`;
  ov.style.display = 'flex';
}

function addLine(termId, text, cls = 'out') {
  const body = $(termId); if (!body) return;
  const div = document.createElement('div'); div.className = 'term-line ' + cls; div.innerHTML = text;
  body.appendChild(div); body.scrollTop = body.scrollHeight;
}

const SETUP_OUTPUTS = {
  create_network: [
    { t: 'prompt', l: 'root@host:~# docker network create --subnet=10.0.0.0/24 lab_net' },
    { t: 'success', l: '7f3c9a2b1d8e4f5a6c7b8d9e0f1a2b3c4d5e6f7a8b9c0d' },
    { t: 'success', l: '✓ Network lab_net created (10.0.0.0/24)' },
  ],
  launch_worm: [
    { t: 'prompt', l: 'root@host:~# docker run --name worm_node --network lab_net --ip 10.0.0.3 ubuntu:latest bash' },
    { t: 'out', l: 'Pulling image ubuntu:latest ...' },
    { t: 'success', l: '✓ worm_node started at 10.0.0.3' },
  ],
  launch_victim: [
    { t: 'prompt', l: 'root@host:~# docker run --name victim_node --network lab_net --ip 10.0.0.8 ubuntu:latest bash' },
    { t: 'success', l: '✓ victim_node started at 10.0.0.8' },
    { t: 'success', l: '✓ OpenSSH configured and running' },
  ],
  install_tools: [
    { t: 'prompt', l: 'root@worm_node:~# apt install -y python3 openssh-server && pip3 install paramiko scp' },
    { t: 'out', l: 'Unpacking python3 ... Done' },
    { t: 'out', l: 'Collecting paramiko ... Downloading paramiko-3.4.0-py3-none-any.whl' },
    { t: 'out', l: 'Collecting scp ... Done' },
    { t: 'success', l: '✓ paramiko 3.4.0 installed — SSH + SCP ready' },
  ],
  plant_files: [
    { t: 'prompt', l: 'root@victim_node:~# echo "abracadabra secret data" > /root/secret1.txt' },
    { t: 'success', l: '✓ Created secret1.txt containing "abracadabra"' },
    { t: 'prompt', l: 'root@victim_node:~# echo "abracadabra key 0x4a2f8c" > /root/data.txt' },
    { t: 'success', l: '✓ Created data.txt containing "abracadabra"' },
    { t: 'warn', l: '⚠ Victim now contains target files — AbraWorm will find them!' },
  ],
};

window.runSetupCmd = async function(btn) {
  const item = btn.closest('.cmd-item'); const key = item.dataset.cmd;
  if (item.classList.contains('done')) return;
  btn.disabled = true; item.classList.add('running');
  showTeachingPopup(key);
  const lines = SETUP_OUTPUTS[key] || [];
  for (const ln of lines) {
    await sleep(380 + Math.random() * 200);
    addLine('setupTerminalBody', ln.l, ln.t === 'prompt' ? 'cmd' : ln.t);
    animatePacket(ln.t === 'success' ? 'ssh' : 'scan');
  }
  item.classList.remove('running'); item.classList.add('done');
  setupDone++;
  const pct = Math.round((setupDone / SETUP_TOTAL) * 100);
  const bar = $('setupProgress'); if (bar) bar.style.width = pct + '%';
  const lbl = $('setupProgressPct'); if (lbl) lbl.textContent = setupDone + ' / ' + SETUP_TOTAL + ' steps';
  if (setupDone === SETUP_TOTAL) {
    setStatus('Lab Ready', 'active');
    $('attackerIndicator').classList.add('on'); $('victimIndicator').classList.add('on');
    $('statPhase').textContent = 'Setup Done';
  }
};

/* ── FOOVIRUS (Recon tab) ── */
window.runRecon = async function() {
  const btn = $('btn-recon'); if (btn) btn.disabled = true;
  setStatus('FooVirus Running!', 'attack');
  $('statPhase').textContent = 'Virus Spreading';

  const lines = [
    { t: 'prompt', l: 'root@worm_node:~# python3 FooVirus.py' },
    { t: 'warn', l: '\nHELLO FROM FooVirus\n' },
    { t: 'warn', l: 'This is a demonstration of how easy it is to write' },
    { t: 'warn', l: 'a self-replicating program. This virus will infect' },
    { t: 'out', l: 'all files with names ending in .foo in the directory.' },
    { t: 'out', l: '' },
    { t: 'out', l: '[*] Reading own source (lines 1-37 of FooVirus.py)...' },
    { t: 'cmd', l: '[*] Scanning directory for *.foo files via glob...' },
    { t: 'out', l: 'Found: program1.foo — not yet infected' },
    { t: 'success', l: '✓ Infecting program1.foo — prepending virus code...' },
    { t: 'out', l: 'Found: program2.foo — not yet infected' },
    { t: 'success', l: '✓ Infecting program2.foo — prepending virus code...' },
    { t: 'out', l: 'Found: data.foo — not yet infected' },
    { t: 'success', l: '✓ Infecting data.foo — prepending virus code...' },
    { t: 'warn', l: 'All .foo files now carry the virus payload!' },
  ];

  for (const ln of lines) {
    await sleep(350 + Math.random() * 150);
    addLine('reconTerminalBody', ln.l, ln.t);
    animatePacket('virus');
  }

  // Animate file grid
  const targets = [['fg-foo1','🦠 infected'],['fg-foo2','🦠 infected'],['fg-foo3','🦠 infected']];
  for (const [id, label] of targets) {
    await sleep(600);
    const el = $(id); if (!el) continue;
    el.style.background = 'rgba(239,68,68,0.2)';
    el.style.borderColor = 'rgba(239,68,68,0.5)';
    el.style.color = '#ef4444';
    el.innerHTML = el.innerHTML.split('<br>')[0] + '<br>' + label;
    animatePacket('virus');
  }

  setStatus('Infected!', 'attack');
  narrate('FooVirus has infected all .foo files! Each infected file, when executed, will re-infect its neighbors.');
};

window.resetRecon = function() {
  $('reconTerminalBody').innerHTML = '<div class="term-line prompt">root@worm_node:~# <span class="cursor">█</span></div>';
  const btn = $('btn-recon'); if (btn) btn.disabled = false;
  ['fg-foo1','fg-foo2','fg-foo3'].forEach(id => {
    const el = $(id); if (!el) return;
    el.style.background = 'rgba(15,23,42,0.8)';
    el.style.borderColor = 'rgba(255,255,255,0.07)';
    el.style.color = '#64748b';
    const name = id === 'fg-foo1' ? 'program1.foo' : (id === 'fg-foo2' ? 'program2.foo' : 'data.foo');
    el.innerHTML = name + '<br>✓ clean';
  });
  setStatus('Ready', 'idle');
  hideNarration();
};

/* ── ABRAWORM ATTACK ── */
const RANDOM_IPS = ['198.51.100.12','203.0.113.44','192.0.2.87','10.0.3.15','172.16.0.22','185.234.12.90','91.108.4.0','45.33.32.156','104.21.0.99','8.8.4.4'];
const USERS = ['admin','root','ubuntu','kak','test'];
const PASSWDS = ['abc123','pasword','qwerty','letmein','monkey'];

function buildWormGrid() {
  const grid = $('wormGrid'); if (!grid) return;
  grid.innerHTML = '';
  for (let i = 0; i < 10; i++) {
    const ip = RANDOM_IPS[i];
    const div = document.createElement('div');
    div.className = 'worm-node'; div.id = 'wn-' + i;
    div.textContent = ip;
    grid.appendChild(div);
  }
}

window.runVictimServer = async function() {
  if (wormRunning) return; wormRunning = true;
  const btn = $('btn-start-server'); if (btn) btn.disabled = true;
  buildWormGrid();
  $('statPhase').textContent = 'Worm Active';
  setStatus('Worm Propagating', 'attack');
  $('attackerCard').querySelector('.node-indicator').classList.add('busy');

  const victimTerm = 'term-victim-attack';
  addLine(victimTerm, 'root@victim_node:~# ls /root/', 'prompt');
  await sleep(400);
  addLine(victimTerm, 'secret1.txt  data.txt  notes.py  backup.sh', 'success');

  const wormTerm = 'term-attacker-attack';
  // Worm main loop
  for (let cycle = 0; cycle < 3 && wormRunning; cycle++) {
    const user = USERS[Math.floor(Math.random()*USERS.length)];
    const passwd = PASSWDS[Math.floor(Math.random()*PASSWDS.length)];
    addLine(wormTerm, '--- Worm Iteration ' + (cycle+1) + ' ---', 'divider');
    for (let i = 0; i < 10 && wormRunning; i++) {
      const ip = RANDOM_IPS[i];
      const wn = $('wn-' + i);
      if (wn) wn.className = 'worm-node scanning';
      await sleep(300);
      animatePacket('scan');
      addLine(wormTerm, 'Trying password ' + passwd + ' for user ' + user + ' at IP: ' + ip, 'out');
      $('statPackets').textContent = packetCount;

      if (i === 7 && cycle === 0) {
        // Successful connection simulation
        if (wn) wn.className = 'worm-node infected';
        infectedCount++;
        $('statServer').textContent = infectedCount;
        animatePacket('worm');
        await sleep(200);
        addLine(wormTerm, '\n\nconnected\n', 'success');
        addLine(wormTerm, "output of 'ls': ['secret1.txt', 'data.txt', 'notes.py']", 'out');
        addLine(wormTerm, 'files of interest at the target: [b\'secret1.txt\', b\'data.txt\']', 'warn');
        await sleep(300); animatePacket('ssh');
        addLine(wormTerm, '✓ SCP GET secret1.txt → local copy saved', 'success');
        await sleep(300); animatePacket('ssh');
        addLine(wormTerm, '✓ SCP GET data.txt → local copy saved', 'success');
        $('statProxy').textContent = '2';
        await sleep(300); animatePacket('worm');
        addLine(wormTerm, '✓ SCP PUT AbraWorm.py → deposited on target!', 'warn');
        addLine(victimTerm, 'root@victim_node:~# ls /root/', 'prompt');
        await sleep(400);
        addLine(victimTerm, 'AbraWorm.py  secret1.txt  data.txt  notes.py  backup.sh', 'warn');
        $('victimCard').classList.add('infected');
        $('victimIndicator').className = 'node-indicator red';
        narrate('AbraWorm successfully infected victim_node! It exfiltrated 2 files and deposited a copy of itself.');
        await sleep(300);
      } else {
        if (wn) wn.className = 'worm-node clean';
        await sleep(120);
      }
    }
  }
  addLine(wormTerm, '--- Worm continues scanning (infinite loop) ---', 'divider');
  addLine(wormTerm, '# Press Ctrl+C to stop', 'cmd');
  const cb = $('btn-run-client'); if (cb) cb.disabled = false;
};

window.runAttackerClient = async function() {
  const btn = $('btn-run-client'); if (btn) btn.disabled = true;
  addLine('term-attacker-attack', '--- Debug mode: targeting 10.0.0.8 (known credentials) ---', 'divider');
  await sleep(300);
  addLine('term-attacker-attack', 'Trying password testpw for user kak at IP: 10.0.0.8', 'out');
  await sleep(400); animatePacket('worm');
  addLine('term-attacker-attack', 'connected!', 'success');
  addLine('term-attacker-attack', "grep -ls abracadabra * → ['secret1.txt', 'data.txt']", 'success');
  animatePacket('ssh');
  addLine('term-attacker-attack', '✓ Exfiltrated secret1.txt, data.txt', 'success');
  animatePacket('worm');
  addLine('term-attacker-attack', '✓ AbraWorm.py deposited on 10.0.0.8', 'warn');
  narrate('Debug mode complete! In real mode, worm would now try uploading exfiltrated files to yyy.yyy.yyy.yyy.');
};

window.resetAttack = function() {
  wormRunning = false;
  ['term-victim-attack','term-attacker-attack'].forEach(id => {
    const el = $(id); if (el) el.innerHTML = '<div class="term-line prompt">root@worm_node:~# <span class="cursor">█</span></div>';
  });
  $('victimCard').classList.remove('infected');
  $('victimIndicator').className = 'node-indicator';
  $('attackerCard').querySelector('.node-indicator').className = 'node-indicator';
  const btn = $('btn-start-server'); if (btn) btn.disabled = false;
  const cb = $('btn-run-client'); if (cb) cb.disabled = true;
  infectedCount = 0; $('statServer').textContent = '0'; $('statProxy').textContent = '0';
  const grid = $('wormGrid'); if (grid) grid.innerHTML = '';
  setStatus('Ready', 'idle'); hideNarration();
};

/* ── PACKET CAPTURE ── */
window.startCapture = async function() {
  if (captureRunning) return; captureRunning = true;
  const tbody = $('captureTableBody'); if (tbody) tbody.innerHTML = '';
  const rows = [
    ['22:14:03.112','10.0.0.3:44831','10.0.0.8:22','TCP','SYN — SSH Connection Attempt'],
    ['22:14:03.115','10.0.0.8:22','10.0.0.3:44831','TCP','SYN-ACK — SSH Server Responds'],
    ['22:14:03.118','10.0.0.3:44831','10.0.0.8:22','SSH','Client Hello + Paramiko/3.4.0'],
    ['22:14:03.155','10.0.0.8:22','10.0.0.3:44831','SSH','Server Hello + Host Key'],
    ['22:14:03.201','10.0.0.3:44831','10.0.0.8:22','SSH','Key Exchange Init (diffie-hellman-group14)'],
    ['22:14:03.450','10.0.0.3:44831','10.0.0.8:22','SSH','Userauth Request: user=kak method=password'],
    ['22:14:03.480','10.0.0.8:22','10.0.0.3:44831','SSH','Userauth Failure → try again'],
    ['22:14:04.100','10.0.0.3:44832','10.0.0.8:22','TCP','SYN — New SSH attempt (next password)'],
    ['22:14:04.300','10.0.0.3:44833','10.0.0.8:22','SSH','Userauth Success!'],
    ['22:14:04.500','10.0.0.3:44833','10.0.0.8:22','SCP','SCP get: /root/secret1.txt'],
    ['22:14:04.650','10.0.0.3:44833','10.0.0.8:22','SCP','SCP get: /root/data.txt'],
    ['22:14:04.800','10.0.0.3:44833','10.0.0.8:22','SCP','SCP put: AbraWorm.py → /root/'],
    ['22:14:05.000','10.0.0.3:44833','10.0.0.8:22','TCP','FIN — SSH Session Closed'],
  ];
  for (const r of rows) {
    await sleep(300);
    const tr = document.createElement('tr');
    const color = r[5].includes('Success') ? '#22c55e' : (r[5].includes('SCP') ? '#06b6d4' : '#94a3b8');
    tr.innerHTML = `<td style="font-family:'JetBrains Mono',monospace;color:#64748b">${r[0]}</td><td style="color:#ef4444;font-family:'JetBrains Mono'">${r[1]}</td><td style="color:#64748b">→</td><td style="color:#8b5cf6;font-family:'JetBrains Mono'">${r[2]}</td><td style="color:#06b6d4">${r[3]}</td><td style="color:${color}">${r[5]}</td>`;
    tbody.appendChild(tr);
    animatePacket(r[5].includes('SCP') ? 'ssh' : 'scan');
  }
  captureRunning = false;
};

window.resetCapture = function() {
  captureRunning = false;
  const tbody = $('captureTableBody'); if (tbody) tbody.innerHTML = '<tr class="empty-row"><td colspan="6">No packets captured yet. Launch AbraWorm on the Attack tab first.</td></tr>';
};

function narrate(msg) {
  const box = $('narrationBox'); if (!box) return;
  box.textContent = '💡 ' + msg; box.style.display = 'flex';
  clearTimeout(narrate._t); narrate._t = setTimeout(hideNarration, 7000);
}
function hideNarration() { const box = $('narrationBox'); if (box) box.style.display = 'none'; }
