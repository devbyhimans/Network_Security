/* ════════════════════════════════════════════════════════
   Experiment 18 – Docker Network Security Lab (Firewall)
   Interactive Simulation JavaScript
════════════════════════════════════════════════════════ */

'use strict';

// ─── State ───────────────────────────────────────────────────
const state = {
  setupDone: 0,
  totalSetup: 6,
  networkReady: false,
  firewallActive: false,
  packetsSent: 0,
  allowed: 0,
  dropped: 0
};

// ─── Helpers ──────────────────────────────────────────────────
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
function randInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }

function nowStr() {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2,'0');
  const mm = String(d.getMinutes()).padStart(2,'0');
  const ss = String(d.getSeconds()).padStart(2,'0');
  return `${hh}:${mm}:${ss}`;
}

function setGlobalStatus(label, cls) {
  document.getElementById('statusText').textContent = label;
  const dot = document.querySelector('.status-dot');
  if(dot) dot.className = 'status-dot ' + cls;
}

function updateStats() {
  document.getElementById('statPackets').textContent = state.packetsSent;
  document.getElementById('statAllowed').textContent = state.allowed;
  document.getElementById('statDropped').textContent = state.dropped;
}

// ─── Tab Switching ────────────────────────────────────────────
function switchTab(tabId) {
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.tab-content').forEach(c => c.style.display = 'none');
  
  const btn = document.querySelector(`.tab-btn[data-tab="${tabId}"]`);
  if(btn) btn.classList.add('active');
  
  const content = document.getElementById('tab-' + tabId);
  if(content) content.style.display = 'block';
}

// ─── Footer Time ─────────────────────────────────────────────
function updateFooterTime() {
  const d = new Date();
  const el = document.getElementById('footerTime');
  if(el) el.textContent = d.toLocaleString();
}
updateFooterTime();
setInterval(updateFooterTime, 1000);

// ════════════════════════════════════════════════════════
//  PACKET ANIMATION
// ════════════════════════════════════════════════════════
function animatePacket(type, isAllowed) {
  return new Promise((resolve) => {
    const container = document.getElementById('packetsContainer');
    if(!container) return resolve();
    
    const lane = document.getElementById('packetLane');
    const laneWidth = lane.offsetWidth;

    const dot = document.createElement('div');
    dot.className = `packet-dot ${type}`;
    dot.style.position = 'absolute';
    dot.style.width = '10px';
    dot.style.height = '10px';
    dot.style.borderRadius = '50%';
    dot.style.background = '#06b6d4';
    dot.style.boxShadow = '0 0 8px #06b6d4';
    
    const top = randInt(20, 80);
    dot.style.top = `${top}%`;
    dot.style.left = '0px';
    container.appendChild(dot);

    let pos = 0;
    const speed = 4;
    const interval = setInterval(() => {
      pos += speed;
      dot.style.left = pos + 'px';
      
      // Hit firewall
      if (pos > laneWidth - 20) {
        clearInterval(interval);
        if (isAllowed) {
          dot.className = 'packet-dot allowed';
          dot.style.background = '#22c55e';
          dot.style.boxShadow = '0 0 10px #22c55e';
          
          setTimeout(() => {
            dot.remove();
            resolve();
          }, 300);
        } else {
          dot.className = 'packet-dot dropped';
          dot.style.background = '#ef4444';
          dot.style.boxShadow = '0 0 10px #ef4444';
          const fwWall = document.getElementById('fwWall');
          if(fwWall) {
             fwWall.classList.add('active');
             setTimeout(() => fwWall.classList.remove('active'), 200);
          }
          setTimeout(() => {
            dot.remove();
            resolve();
          }, 300);
        }
      }
    }, 16);
  });
}

// ════════════════════════════════════════════════════════
//  SETUP TERMINAL
// ════════════════════════════════════════════════════════
const setupOutputMap = {
  1: [
    { cls: 'cmd', text: '# docker network create --subnet=10.0.0.0/24 lab_net' },
    { cls: 'out', text: '3a8f7d2c9b1e4f5a6b7c8d9e0f1a2b3c4d5e6f7a' }
  ],
  2: [
    { cls: 'cmd', text: '# docker run -it --name victim_node --network lab_net --ip 10.0.0.8 --cap-add=NET_ADMIN ubuntu:latest bash' },
    { cls: 'success', text: 'root@victim_node:/#' }
  ],
  3: [
    { cls: 'cmd', text: 'root@victim_node:/# apt install -y iptables iputils-ping netcat-openbsd' },
    { cls: 'out', text: 'Reading package lists... Done' },
    { cls: 'out', text: 'Building dependency tree... Done' },
    { cls: 'success', text: 'Setting up iptables (1.8.7-1ubuntu5) ...' }
  ],
  4: [
    { cls: 'cmd', text: '# docker run -it --name attacker_node --network lab_net --ip 10.0.0.3 ubuntu:latest bash' },
    { cls: 'success', text: 'root@attacker_node:/#' }
  ],
  5: [
    { cls: 'cmd', text: 'root@attacker_node:/# apt install -y iputils-ping netcat-openbsd' },
    { cls: 'out', text: 'Reading package lists... Done' },
    { cls: 'success', text: 'Setting up netcat-openbsd (1.218-4) ...' }
  ],
  6: [
    { cls: 'cmd', text: 'root@victim_node:/# iptables -L' },
    { cls: 'out', text: 'Chain INPUT (policy ACCEPT)' },
    { cls: 'out', text: 'target     prot opt source               destination' },
    { cls: 'out', text: 'Chain FORWARD (policy ACCEPT)' },
    { cls: 'out', text: 'target     prot opt source               destination' },
    { cls: 'out', text: 'Chain OUTPUT (policy ACCEPT)' },
    { cls: 'out', text: 'target     prot opt source               destination' }
  ]
};

async function runSetupCmd(btn, stepNum) {
  const item = btn.closest('.cmd-item');
  if (item.classList.contains('done') || item.classList.contains('running')) return;
  
  const lines = setupOutputMap[stepNum] || [];
  item.classList.add('running');
  btn.textContent = '⏳ Running';
  btn.classList.add('done');
  
  const body = document.getElementById('setupTerminalBody');

  for (const line of lines) {
    await sleep(300);
    const div = document.createElement('div');
    div.className = 'term-line ' + line.cls;
    div.textContent = line.text;
    body.appendChild(div);
    body.scrollTop = body.scrollHeight;
  }

  item.classList.remove('running');
  item.classList.add('done');
  btn.textContent = '✓ Done';

  state.setupDone++;
  const pct = Math.round((state.setupDone / state.totalSetup) * 100);
  document.getElementById('setupProgress').style.width = pct + '%';
  document.getElementById('setupProgressPct').textContent = `${state.setupDone} / ${state.totalSetup} steps`;

  if (state.setupDone === state.totalSetup) {
    setGlobalStatus('Lab Ready', 'done');
    state.networkReady = true;
    const fin = document.createElement('div');
    fin.className = 'term-line success';
    fin.textContent = '✓ Setup complete. Go to "Config Firewall" tab.';
    body.appendChild(fin);
    body.scrollTop = body.scrollHeight;
  }
}

// ════════════════════════════════════════════════════════
//  FIREWALL CONFIG
// ════════════════════════════════════════════════════════
async function activateFirewall() {
  if (!state.networkReady) {
    alert("Please complete Setup first!");
    return;
  }
  const btn = document.getElementById('btn-fw-activate');
  btn.disabled = true;
  btn.innerHTML = '<span>⏳ Applying Rules...</span>';

  const body = document.getElementById('fwTerminalBody');
  const lines = [
    { cls: 'cmd', text: 'root@victim_node:~# ./myfirewall.sh' },
    { cls: 'out', text: 'Flushing existing rules...' },
    { cls: 'out', text: 'Creating myfirewall.rules chain...' },
    { cls: 'out', text: 'Adding ACCEPT rules for lo, icmp, tcp 22, 80...' },
    { cls: 'out', text: 'Adding REJECT rule with icmp-host-prohibited...' },
    { cls: 'success', text: 'Firewall rules successfully applied!' }
  ];

  for (const line of lines) {
    await sleep(400);
    const div = document.createElement('div');
    div.className = 'term-line ' + line.cls;
    div.textContent = line.text;
    body.appendChild(div);
    body.scrollTop = body.scrollHeight;
  }

  state.firewallActive = true;
  document.getElementById('fwWall').style.opacity = '1';
  document.getElementById('statPhase').textContent = 'Firewall Active';
  setGlobalStatus('Firewall Active', 'done');
  btn.innerHTML = '<span>✅ Firewall Activated</span>';
}

// ════════════════════════════════════════════════════════
//  TRAFFIC TESTING
// ════════════════════════════════════════════════════════
async function sendTraffic() {
  if (!state.firewallActive) {
    alert("Please configure the firewall first!");
    return;
  }
  
  const typeStr = document.getElementById('trafficType').value;
  const btn = document.getElementById('btn-send');
  btn.disabled = true;
  
  const body = document.getElementById('testTerminalBody');
  const capBody = document.getElementById('captureTableBody');
  
  // Clear empty row if exists
  const emptyRow = capBody.querySelector('.empty-row');
  if (emptyRow) emptyRow.remove();

  let cmd = '';
  let expected = true; // true = ACCEPT, false = REJECT
  let portInfo = '';

  switch(typeStr) {
    case 'icmp': cmd = 'ping -c 1 10.0.0.8'; expected = true; portInfo = 'ICMP'; break;
    case 'ssh': cmd = 'nc -vz 10.0.0.8 22'; expected = true; portInfo = 'TCP 22'; break;
    case 'http': cmd = 'nc -vz 10.0.0.8 80'; expected = true; portInfo = 'TCP 80'; break;
    case 'https': cmd = 'nc -vz 10.0.0.8 443'; expected = true; portInfo = 'TCP 443'; break;
    case 'telnet': cmd = 'nc -vz 10.0.0.8 23'; expected = false; portInfo = 'TCP 23'; break;
    case 'dns': cmd = 'nc -vzu 10.0.0.8 53'; expected = false; portInfo = 'UDP 53'; break;
  }

  const div1 = document.createElement('div');
  div1.className = 'term-line cmd';
  div1.textContent = 'root@attacker_node:~# ' + cmd;
  body.appendChild(div1);
  body.scrollTop = body.scrollHeight;

  state.packetsSent++;
  await animatePacket('normal', expected);

  const div2 = document.createElement('div');
  if (expected) {
    state.allowed++;
    div2.className = 'term-line success';
    if(typeStr === 'icmp') {
      div2.textContent = '64 bytes from 10.0.0.8: icmp_seq=1 ttl=64 time=0.08 ms';
    } else {
      div2.textContent = 'Connection to 10.0.0.8 port succeeded!';
    }
  } else {
    state.dropped++;
    div2.className = 'term-line error';
    div2.style.color = '#ef4444';
    div2.textContent = 'nc: connect to 10.0.0.8 failed: No route to host (Host Prohibited)';
  }
  body.appendChild(div2);
  body.scrollTop = body.scrollHeight;

  // Add to log capture
  const tr = document.createElement('tr');
  tr.innerHTML = `
    <td>${nowStr()}</td>
    <td>10.0.0.3</td>
    <td>10.0.0.8</td>
    <td>${portInfo}</td>
    <td style="color: ${expected ? '#22c55e' : '#ef4444'}">${expected ? '✅ ACCEPTED' : '❌ REJECTED'}</td>
  `;
  capBody.appendChild(tr);

  updateStats();
  btn.disabled = false;
}
