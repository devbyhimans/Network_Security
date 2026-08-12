/* ════════════════════════════════════════════════════════
   Experiment 19 – SOCKS Proxy Client-Server Lab
   Interactive Simulation — Teaching Mode
   Features: Step narration, tooltips, animated popups,
   packet animations, SOCKS5 protocol explanations
════════════════════════════════════════════════════════ */
'use strict';

// ─── State ───────────────────────────────────────────────────
var state = {
  setupDone: 0,
  totalSetup: 5,
  networkReady: false,
  proxyRunning: false,
  serverRunning: false,
  packetsSent: 0,
  captureRunning: false
};

// ─── Helpers ──────────────────────────────────────────────────
function sleep(ms) { return new Promise(function(r) { setTimeout(r, ms); }); }
function randInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }

function nowStr() {
  var d = new Date();
  var hh = String(d.getHours()).padStart(2,'0');
  var mm = String(d.getMinutes()).padStart(2,'0');
  var ss = String(d.getSeconds()).padStart(2,'0');
  var us = String(d.getMilliseconds()).padStart(3,'0') + '000';
  return hh + ':' + mm + ':' + ss + '.' + us;
}

function setGlobalStatus(label, cls) {
  document.getElementById('statusText').textContent = label;
  var dot = document.querySelector('.status-dot');
  dot.className = 'status-dot ' + cls;
}

function updateStats() {
  document.getElementById('statPackets').textContent = state.packetsSent;
  document.getElementById('statProxy').textContent   = state.proxyRunning ? 'Online (1080)' : 'Offline';
  document.getElementById('statServer').textContent  = state.serverRunning ? 'Online (9000)' : 'Offline';
}

function addTermLine(parent, cls, text) {
  var d = document.createElement('div');
  d.className = 'term-line ' + cls;
  d.innerHTML = text;
  parent.appendChild(d);
  parent.scrollTop = parent.scrollHeight;
}

// ════════════════════════════════════════════════════════
//  TEACHING POPUP SYSTEM
// ════════════════════════════════════════════════════════
var popupQueue = [];
var popupShowing = false;

function showTeachingPopup(title, body, color, duration) {
  if (!color) color = '#06b6d4';
  popupQueue.push({ title: title, body: body, color: color });
  if (!popupShowing) drainPopupQueue();
}

function drainPopupQueue() {
  if (popupQueue.length === 0) { popupShowing = false; return; }
  popupShowing = true;
  var item = popupQueue.shift();
  var title = item.title, body = item.body, color = item.color;

  var overlay = document.getElementById('teachingOverlay');
  overlay.innerHTML =
    '<div class="teaching-popup" style="border-color:' + color + '; box-shadow: 0 0 30px ' + color + '33;">' +
      '<div class="popup-header" style="color:' + color + '">' +
        '<span class="popup-icon">💡</span>' +
        '<span class="popup-title">' + title + '</span>' +
        '<button class="popup-close" onclick="closeTeachingPopup()">✕ Close</button>' +
      '</div>' +
      '<div class="popup-body">' + body + '</div>' +
      '<div style="margin-top:0.75rem;font-size:0.7rem;color:#475569;text-align:right">Click ✕ or outside to close</div>' +
    '</div>';
  overlay.style.display = 'flex';
}

function closeTeachingPopup() {
  document.getElementById('teachingOverlay').style.display = 'none';
  popupShowing = false;
  if (popupQueue.length > 0) drainPopupQueue();
}

// ════════════════════════════════════════════════════════
//  NARRATION BOX (bottom status bar)
// ════════════════════════════════════════════════════════
function setNarration(text, type) {
  if (!type) type = 'info';
  var box = document.getElementById('narrationBox');
  var icons = { info: '📖', warn: '⚠️', attack: '🔗', success: '✅', scan: '🔍' };
  var colors = { info: '#06b6d4', warn: '#f59e0b', attack: '#22c55e', success: '#22c55e', scan: '#8b5cf6' };
  var col = colors[type] || colors.info;
  var icon = icons[type] || '📖';
  box.style.borderColor = col;
  box.style.color = col;
  box.innerHTML = '<span style="margin-right:0.5rem">' + icon + '</span>' + text;
  box.style.display = 'flex';
  box.style.opacity = '1';
}

// ════════════════════════════════════════════════════════
//  PACKET ANIMATION
// ════════════════════════════════════════════════════════
function animatePacket(type, count, delay, label) {
  if (!count) count = 1;
  if (!delay) delay = 0;
  if (!label) label = '';

  return new Promise(function(resolve) {
    var container = document.getElementById('packetsContainer');
    var lane = document.getElementById('packetLane');
    var laneWidth = lane.offsetWidth;

    for (var i = 0; i < count; i++) {
      (function(idx) {
        setTimeout(function() {
          var dot = document.createElement('div');
          dot.className = 'packet-dot ' + type;
          dot.style.top = randInt(25, 75) + '%';
          dot.style.left = '0px';
          dot.style.position = 'absolute';
          dot.style.zIndex = '20';

          if (label) {
            var lbl = document.createElement('div');
            lbl.style.cssText = 'position:absolute;top:-18px;left:50%;transform:translateX(-50%);font-size:9px;font-family:\'JetBrains Mono\',monospace;color:#fff;background:rgba(0,0,0,0.7);padding:1px 4px;border-radius:3px;white-space:nowrap;pointer-events:none;';
            lbl.textContent = label;
            dot.appendChild(lbl);
          }

          container.appendChild(dot);
          state.packetsSent++;
          updateStats();

          var pos = 0;
          var interval = setInterval(function() {
            pos += 4;
            dot.style.left = pos + 'px';
            if (pos > laneWidth) {
              clearInterval(interval);
              dot.remove();
              if (idx === count - 1) resolve();
            }
          }, 16);
        }, delay + idx * randInt(100, 200));
      })(i);
    }
  });
}

// ─── Tab Switching ────────────────────────────────────────────
document.querySelectorAll('.tab-btn').forEach(function(btn) {
  btn.addEventListener('click', function() {
    document.querySelectorAll('.tab-btn').forEach(function(b) { b.classList.remove('active'); });
    document.querySelectorAll('.tab-content').forEach(function(c) { c.classList.remove('active'); });
    btn.classList.add('active');
    document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
  });
});

// ─── Footer Time ─────────────────────────────────────────────
function updateFooterTime() {
  var el = document.getElementById('footerTime');
  if (el) el.textContent = new Date().toLocaleString();
}
updateFooterTime();
setInterval(updateFooterTime, 1000);

// ════════════════════════════════════════════════════════
//  SETUP COMMANDS MAP
// ════════════════════════════════════════════════════════
var setupOutputMap = {
  'create_network': {
    popup: {
      title: 'Step 1: Creating an Isolated Docker Network',
      body: '<b>Docker Bridge Network</b> creates a private virtual switch that only your containers can use.<br><br>' +
            '<code>--subnet=10.0.0.0/24</code> means IPs from 10.0.0.1 – 10.0.0.254 are available.<br><br>' +
            '🔒 No traffic can reach the internet — perfectly safe for experiments!',
      color: '#06b6d4'
    },
    lines: [
      { cls: 'cmd',     text: '# docker network create --subnet=10.0.0.0/24 lab_net' },
      { cls: 'out',     text: '  3a8f7d2c9b1e4f5a6b7c8d9e0f1a2b3c4d5e6f7a' },
      { cls: 'success', text: '  [✔] Network "lab_net" created successfully.' }
    ]
  },
  'launch_victim': {
    popup: {
      title: 'Step 2: Launching the Proxy & Server Node',
      body: 'This container (victim_node) will host both the <b>Dante SOCKS proxy</b> and the <b>Python App Server</b>.<br><br>' +
            '<code>--ip 10.0.0.8</code> gives it a static IP so the client always knows where the proxy is.',
      color: '#8b5cf6'
    },
    lines: [
      { cls: 'cmd',     text: '# docker run -it --name victim_node --network lab_net --ip 10.0.0.8 ubuntu:latest bash' },
      { cls: 'out',     text: '  Status: Downloaded newer image for ubuntu:latest' },
      { cls: 'out',     text: '  • Name    : victim_node' },
      { cls: 'out',     text: '  • IP Addr : 10.0.0.8  ← STATIC' },
      { cls: 'success', text: '  [✔] victim_node is running.' }
    ]
  },
  'install_victim': {
    popup: {
      title: 'Step 3: Installing Dante Server on Victim',
      body: '<b>dante-server</b> provides the <code>danted</code> SOCKS proxy daemon.<br><br>' +
            'SOCKS stands for <b>Socket Secure</b>. It operates at Layer 5 (Session Layer) and is protocol-agnostic — it forwards TCP/UDP for any application without understanding the payload!',
      color: '#06b6d4'
    },
    lines: [
      { cls: 'cmd',     text: '  root@victim_node:/# apt update && apt install -y dante-server python3 iputils-ping tcpdump' },
      { cls: 'out',     text: '  Reading package lists... Done' },
      { cls: 'out',     text: '  Installing: dante-server (1.4.3) python3 (3.10.12) tcpdump (4.99.1)' },
      { cls: 'out',     text: '    dante-server   [██████████] OK' },
      { cls: 'out',     text: '    python3         [██████████] OK' },
      { cls: 'success', text: '  [✔] All packages installed on victim_node.' }
    ]
  },
  'launch_attacker': {
    popup: {
      title: 'Step 4: Launching the Client Node',
      body: 'This container (attacker_node) acts as the <b>Application Client</b>.<br><br>' +
            'It will run <code>DemoExptClient.py</code> which uses standard Python sockets — completely unaware it will be proxied!',
      color: '#ef4444'
    },
    lines: [
      { cls: 'cmd',     text: '# docker run -it --name attacker_node --network lab_net --ip 10.0.0.3 ubuntu:latest bash' },
      { cls: 'out',     text: '  • Name    : attacker_node' },
      { cls: 'out',     text: '  • IP Addr : 10.0.0.3  ← STATIC' },
      { cls: 'success', text: '  [✔] attacker_node is running.' }
    ]
  },
  'install_attacker': {
    popup: {
      title: 'Step 5: Installing dante-client (socksify)',
      body: '<b>socksify</b> is a tool from the <code>dante-client</code> package that uses <b>LD_PRELOAD</b> to transparently socksify any application.<br><br>' +
            'LD_PRELOAD intercepts standard C library calls like <code>connect()</code> <i>before</i> they reach the kernel, and silently redirects them to the SOCKS proxy!<br><br>' +
            '🎯 Zero code changes needed in <code>DemoExptClient.py</code>!',
      color: '#ef4444'
    },
    lines: [
      { cls: 'cmd',     text: '  root@attacker_node:/# apt install -y dante-client python3 iputils-ping tcpdump' },
      { cls: 'out',     text: '  Installing: dante-client (1.4.3) python3 (3.10.12)' },
      { cls: 'out',     text: '    dante-client   [██████████] OK' },
      { cls: 'out',     text: '    python3         [██████████] OK' },
      { cls: 'success', text: '  [✔] dante-client installed. "socksify" command is now available.' }
    ]
  }
};

var setupStepsDone = 0;

async function runSetupCmd(btn) {
  var item = btn.closest('.cmd-item');
  if (item.classList.contains('done') || item.classList.contains('running')) return;

  var cmdKey = item.dataset.cmd;
  var entry  = setupOutputMap[cmdKey] || { lines: [] };
  item.classList.add('running');
  btn.textContent = '⏳ Running';

  if (entry.popup) {
    showTeachingPopup(entry.popup.title, entry.popup.body, entry.popup.color);
  }

  var body = document.getElementById('setupTerminalBody');

  for (var i = 0; i < entry.lines.length; i++) {
    await sleep(randInt(250, 500));
    addTermLine(body, entry.lines[i].cls, entry.lines[i].text);
  }

  if (cmdKey === 'launch_victim') {
    document.getElementById('victimCard').classList.add('active');
    document.getElementById('victimIndicator').classList.add('on');
    setNarration('Victim/Proxy container is ONLINE at 10.0.0.8.', 'success');
  }
  if (cmdKey === 'launch_attacker') {
    document.getElementById('attackerCard').classList.add('active');
    document.getElementById('attackerIndicator').classList.add('on');
    setNarration('Client container is ONLINE at 10.0.0.3.', 'warn');
  }

  item.classList.remove('running');
  item.classList.add('done');
  btn.textContent = '✓ Done';

  setupStepsDone++;
  var pct = Math.round((setupStepsDone / 5) * 100);
  document.getElementById('setupProgress').style.width = pct + '%';
  document.getElementById('setupProgressPct').textContent = setupStepsDone + ' / 5 steps';

  if (setupStepsDone === 5) {
    setGlobalStatus('Lab Ready', 'done');
    state.networkReady = true;
    addTermLine(body, 'success', '  ✓ Docker lab fully configured! Click the Recon tab to test connectivity →');
    setNarration('🎉 Lab is fully set up! Proceed to Recon tab to test connectivity, then the SOCKS Proxy & App tab.', 'success');
    showTeachingPopup('Lab is Ready!',
      'Your Docker lab is configured:<br><br>' +
      '<b>Client Node</b> (10.0.0.3) 💻 ←→ <b>Proxy/Server Node</b> (10.0.0.8) 🖥️<br><br>' +
      '▶ <b>Next:</b> Use the <b>SOCKS Proxy &amp; App</b> tab to see transparent proxification in action!',
      '#22c55e');
  }
  updateStats();
}

// ════════════════════════════════════════════════════════
//  RECON — PING
// ════════════════════════════════════════════════════════
async function runRecon() {
  var btn = document.getElementById('btn-recon');
  var term = document.getElementById('reconTerminalBody');
  if (btn.disabled) return;

  btn.disabled = true;
  term.innerHTML = '';
  addTermLine(term, 'prompt', 'root@attacker_node:~# ping -c 4 10.0.0.8');

  setGlobalStatus('Pinging...', 'scanning');
  document.getElementById('statPhase').textContent = 'Ping Test';
  document.getElementById('laneLabel').textContent = '🔵 ICMP Ping in Progress';

  showTeachingPopup('Phase 1: Direct Connectivity Check',
    'We ping 10.0.0.8 directly to verify basic IP connectivity over <code>lab_net</code>.<br><br>' +
    'This traffic is <b>direct</b> — it does NOT go through any proxy.<br><br>' +
    '✅ <code>ttl=64</code> means 64 hops remaining — normal for a single-hop Docker bridge.',
    '#8b5cf6');

  setNarration('Sending ICMP Echo Request packets from client (10.0.0.3) to victim (10.0.0.8)...', 'scan');
  await sleep(500);
  addTermLine(term, 'out', 'PING 10.0.0.8 (10.0.0.8) 56(84) bytes of data.');

  for (var i = 1; i <= 4; i++) {
    await animatePacket('ping', 1, 0, 'ICMP Echo');
    addTermLine(term, 'success', '64 bytes from 10.0.0.8: icmp_seq=' + i + ' ttl=64 time=0.0' + (i+1) + ' ms  ✔');
    await sleep(300);
  }

  await sleep(200);
  addTermLine(term, 'out', '--- 10.0.0.8 ping statistics ---');
  addTermLine(term, 'success', '4 packets transmitted, 4 received, 0% packet loss, time 3065ms');

  btn.innerText = '✓ Completed';
  document.getElementById('laneLabel').textContent = '✅ Connectivity Confirmed';
  setGlobalStatus('Ping Done', 'done');
  setNarration('✅ Ping successful! Both nodes communicate over the Docker bridge. Ready to test SOCKS proxying!', 'success');
}

function resetRecon() {
  var btn = document.getElementById('btn-recon');
  btn.disabled = false;
  btn.innerText = '📡 Ping Victim (10.0.0.8)';
  document.getElementById('reconTerminalBody').innerHTML = '<div class="term-line prompt">root@attacker_node:~# <span class="cursor">█</span></div>';
  document.getElementById('laneLabel').textContent = 'Isolated Docker Bridge';
  setGlobalStatus('Ready', 'idle');
}

// ════════════════════════════════════════════════════════
//  ATTACK / SOCKS PROXY TAB
// ════════════════════════════════════════════════════════
async function runVictimServer() {
  var btn = document.getElementById('btn-start-server');
  var term = document.getElementById('term-victim-attack');
  if (btn.disabled) return;

  btn.disabled = true;
  term.innerHTML = '';

  showTeachingPopup('Starting the SOCKS Proxy + App Server',
    '<b>1. Configure danted.conf</b>: Tell Dante to listen on 127.0.0.1:1080 and allow connections from our subnet.<br><br>' +
    '<b>2. danted -D</b>: Start the Dante SOCKS proxy daemon in the background on port 1080.<br><br>' +
    '<b>3. DemoExptServer.py</b>: Start our custom Python app server on port 9000. This is the target the client wants to reach via the proxy!',
    '#06b6d4');

  setNarration('Starting Dante SOCKS proxy daemon on port 1080, then the Python app server on port 9000...', 'info');

  addTermLine(term, 'prompt', 'root@victim_node:/# cp /host/etc_danted.conf /etc/danted.conf');
  await sleep(600);
  addTermLine(term, 'success', '  [✔] Config: internal: 0.0.0.0 port = 1080  |  external: eth0');

  await sleep(400);
  addTermLine(term, 'prompt', 'root@victim_node:/# danted -D');
  await sleep(700);
  state.proxyRunning = true;
  updateStats();
  addTermLine(term, 'success', '  [✔] Dante SOCKS5 proxy started. Listening on 0.0.0.0:1080');
  addTermLine(term, 'out',     '      Method: none (no authentication required)');
  addTermLine(term, 'out',     '      Client ACL: 10.0.0.0/24 → PASS');

  await sleep(600);
  addTermLine(term, 'prompt', 'root@victim_node:/# python3 DemoExptServer.py');
  await sleep(500);
  addTermLine(term, 'success', '  [Server DemoExptServer.py accepting clients] — Port 9000');
  addTermLine(term, 'out',     '      Commands available: date, ls, pwd, user, quit');

  state.serverRunning = true;
  updateStats();

  btn.innerText = '✓ Proxy & Server Running';
  document.getElementById('btn-run-client').disabled = false;
  setGlobalStatus('Services Online', 'done');
  setNarration('✅ Proxy (port 1080) and App Server (port 9000) are both online. Now run the socksified client!', 'success');
}

async function runAttackerClient() {
  var btn = document.getElementById('btn-run-client');
  var term = document.getElementById('term-attacker-attack');
  var serverTerm = document.getElementById('term-victim-attack');
  if (btn.disabled) return;

  btn.disabled = true;
  term.innerHTML = '';

  document.getElementById('statPhase').textContent = 'SOCKS Tunnel';
  setGlobalStatus('Client Connecting...', 'scanning');
  document.getElementById('laneLabel').textContent = '🔗 SOCKS5 Handshake in Progress';

  showTeachingPopup('Transparent SOCKS Proxification',
    '<b>export SOCKS_SERVER=10.0.0.8:1080</b>: Tells dante-client where the proxy is.<br><br>' +
    '<b>socksify python3 ...</b>: Uses LD_PRELOAD to hook into DemoExptClient.py\'s socket calls.<br><br>' +
    'When DemoExptClient.py calls <code>socket.connect(("10.0.0.8", 9000))</code>, socksify intercepts it and instead connects to <b>the proxy at :1080</b>, performs the SOCKS5 handshake, and asks the proxy to forward traffic to <b>10.0.0.8:9000</b>!',
    '#22c55e');

  addTermLine(term, 'prompt', 'root@attacker_node:~# export SOCKS_SERVER=10.0.0.8:1080');
  await sleep(800);
  addTermLine(term, 'out',    '  [dante-client reads /etc/socks.conf for proxy config]');
  await sleep(500);
  addTermLine(term, 'prompt', 'root@attacker_node:~# socksify python3 DemoExptClient.py 10.0.0.8 9000');
  await sleep(600);

  setNarration('SOCKS5 handshake starting! Purple packets = SOCKS protocol negotiation to port 1080.', 'scan');

  // Step 1: TCP connect to proxy port 1080
  addTermLine(term, 'warn', '  [socksify] Intercepted connect() → redirecting to proxy 10.0.0.8:1080');
  await animatePacket('scan', 1, 0, 'TCP→1080');
  await sleep(400);

  // Step 2: SOCKS5 Greeting
  addTermLine(term, 'out', '  [SOCKS5] Sending greeting: VER=5, NMETHODS=1, METHOD=NO_AUTH');
  await animatePacket('scan', 1, 0, 'SOCKS Greet');
  await sleep(400);

  // Step 3: SOCKS5 Reply
  addTermLine(term, 'out', '  [SOCKS5] Server reply: VER=5, METHOD=0 (no auth) ✔');
  await sleep(300);

  // Step 4: SOCKS5 Connect Request
  addTermLine(term, 'out', '  [SOCKS5] Sending CONNECT request: DST=10.0.0.8, PORT=9000');
  await animatePacket('scan', 1, 0, 'SOCKS CONNECT');
  await sleep(500);

  // Step 5: SOCKS5 Success Reply
  addTermLine(term, 'success', '  [SOCKS5] Reply: REP=0 (SUCCESS) — tunnel established to 10.0.0.8:9000!');
  document.getElementById('laneLabel').textContent = '🟢 Proxied Application Data';
  setNarration('Handshake complete! Application data now flows through the SOCKS tunnel.', 'success');

  await sleep(600);

  // Server side shows client connected
  addTermLine(serverTerm, 'out', '');
  addTermLine(serverTerm, 'out', 'Client 10.0.0.3 connected using port 45822');

  // Welcome message
  addTermLine(term, 'success', 'Welcome to DemoExptServer.py; type help for command list.');
  addTermLine(term, 'prompt',  'Command? █');

  await sleep(1200);

  // Simulate 'date' command
  addTermLine(term, 'cmd', '  date');
  await animatePacket('ping', 1, 0, 'APP→date');
  await sleep(700);
  addTermLine(term, 'out', 'Wed Oct 12 10:30:45 2026');
  await animatePacket('ping', 1, 0, 'APP←resp');
  addTermLine(term, 'prompt', 'Command? █');

  await sleep(1000);

  // Simulate 'ls' command
  addTermLine(term, 'cmd', '  ls');
  await animatePacket('ping', 1, 0, 'APP→ls');
  await sleep(800);
  addTermLine(term, 'out', 'total 16');
  addTermLine(term, 'out', '-rw-r--r-- 1 root root 2649 Oct 12 10:00 DemoExptClient.py');
  addTermLine(term, 'out', '-rw-r--r-- 1 root root 4106 Oct 12 10:00 DemoExptServer.py');
  await animatePacket('ping', 1, 0, 'APP←resp');
  addTermLine(term, 'prompt', 'Command? █');

  await sleep(1000);

  // Simulate 'quit'
  addTermLine(term, 'cmd', '  quit');
  await animatePacket('ping', 1, 0, 'APP→quit');
  await sleep(400);
  addTermLine(term, 'warn', '  [Connection closed by client]');

  showTeachingPopup('Application Data Encapsulation',
    'Every <code>ls</code> and <code>date</code> command was sent as <b>raw TCP payload</b> through the SOCKS tunnel.<br><br>' +
    'The Dante proxy simply <b>relayed bytes</b> between the client\'s connection to port 1080 and its own connection to port 9000.<br><br>' +
    'The App Server on port 9000 never knew the client was behind a proxy!<br><br>' +
    '✅ Check the <b>Packet Capture</b> tab to see ALL traffic goes to port 1080, not 9000.',
    '#06b6d4');

  btn.innerText = '✓ Session Complete';
  setGlobalStatus('SOCKS Tunnel Demo Done', 'done');
  setNarration('✅ Session complete! Go to Packet Capture to see the proxy traffic signature.', 'success');
}

function resetAttack() {
  document.getElementById('term-attacker-attack').innerHTML = '<div class="term-line prompt">root@attacker_node:~# <span class="cursor">█</span></div>';
  var runBtn = document.getElementById('btn-run-client');
  runBtn.disabled = !state.serverRunning;
  runBtn.innerText = '🔗 Run Socksified Client';
  document.getElementById('laneLabel').textContent = 'Isolated Docker Bridge';
  setGlobalStatus('Ready', 'idle');
}

// ════════════════════════════════════════════════════════
//  PACKET CAPTURE
// ════════════════════════════════════════════════════════
async function startCapture() {
  if (state.captureRunning) return;
  state.captureRunning = true;

  showTeachingPopup('Reading the tcpdump Capture',
    'Notice the <b>Destination port</b> in every row.<br><br>' +
    'Even though <code>DemoExptClient.py</code> was told to connect to port <b>9000</b>, ALL traffic goes to port <b>1080</b> (the SOCKS proxy)!<br><br>' +
    'The SOCKS5 handshake rows are highlighted in <b style="color:#8b5cf6">purple</b>.<br>' +
    'The proxied application rows are highlighted in <b style="color:#22c55e">green</b>.',
    '#8b5cf6');

  setNarration('📡 tcpdump: ALL packets go to port 1080. socksify proved effective — zero direct connections to port 9000!', 'scan');

  var tbody = document.getElementById('captureTableBody');
  tbody.innerHTML = '';

  var pkts = [
    { src: '10.0.0.3:45822', dst: '10.0.0.8:1080', flags: '[S]',   info: '(1) TCP SYN to proxy',                         type: 'handshake' },
    { src: '10.0.0.8:1080',  dst: '10.0.0.3:45822', flags: '[S.]',  info: '(2) TCP SYN-ACK from proxy',                   type: 'handshake' },
    { src: '10.0.0.3:45822', dst: '10.0.0.8:1080', flags: '[A]',   info: '(3) TCP ACK — connection established',          type: 'handshake' },
    { src: '10.0.0.3:45822', dst: '10.0.0.8:1080', flags: '[P.]',  info: '(4) SOCKS5 Greeting — auth methods offered',   type: 'socks' },
    { src: '10.0.0.8:1080',  dst: '10.0.0.3:45822', flags: '[P.]',  info: '(5) SOCKS5 Selection — NO AUTH chosen',        type: 'socks' },
    { src: '10.0.0.3:45822', dst: '10.0.0.8:1080', flags: '[P.]',  info: '(6) SOCKS5 CONNECT request — DST:9000',        type: 'socks' },
    { src: '10.0.0.8:1080',  dst: '10.0.0.3:45822', flags: '[P.]',  info: '(7) SOCKS5 Reply — SUCCESS, tunnel ready!',    type: 'socks' },
    { src: '10.0.0.3:45822', dst: '10.0.0.8:1080', flags: '[P.]',  info: '(8) APP DATA: "date\\n" (encapsulated)',        type: 'app' },
    { src: '10.0.0.8:1080',  dst: '10.0.0.3:45822', flags: '[P.]',  info: '(9) APP DATA: "Wed Oct 12 10:30:45 2026"',    type: 'app' },
    { src: '10.0.0.3:45822', dst: '10.0.0.8:1080', flags: '[P.]',  info: '(10) APP DATA: "ls\\n" (encapsulated)',        type: 'app' },
    { src: '10.0.0.8:1080',  dst: '10.0.0.3:45822', flags: '[P.]',  info: '(11) APP DATA: "total 16\\n..." (response)',  type: 'app' },
    { src: '10.0.0.3:45822', dst: '10.0.0.8:1080', flags: '[F.]',  info: '(12) TCP FIN — client closing connection',     type: 'handshake' }
  ];

  for (var i = 0; i < pkts.length; i++) {
    await sleep(randInt(400, 700));
    var p = pkts[i];
    var row = document.createElement('tr');

    if (p.type === 'socks') row.style.background = 'rgba(139,92,246,0.10)';
    else if (p.type === 'app') row.style.background = 'rgba(34,197,94,0.08)';

    var badge = '';
    if (p.type === 'socks') badge = '<span style="background:#8b5cf622;color:#8b5cf6;border:1px solid #8b5cf6;border-radius:4px;padding:1px 5px;font-size:10px;margin-left:6px;">SOCKS5</span>';
    else if (p.type === 'app') badge = '<span style="background:#22c55e22;color:#22c55e;border:1px solid #22c55e;border-radius:4px;padding:1px 5px;font-size:10px;margin-left:6px;">APP DATA</span>';

    row.innerHTML =
      '<td>' + nowStr() + '</td>' +
      '<td>' + p.src + '</td>' +
      '<td style="color:var(--text-muted)">→</td>' +
      '<td>' + p.dst + '</td>' +
      '<td style="color:var(--accent-blue)">TCP</td>' +
      '<td>' + p.info + badge + '</td>';
    tbody.appendChild(row);
  }

  state.captureRunning = false;
}

function resetCapture() {
  document.getElementById('captureTableBody').innerHTML = '<tr class="empty-row"><td colspan="6">No packets captured yet. Run the client on the previous tab first.</td></tr>';
  state.captureRunning = false;
}
