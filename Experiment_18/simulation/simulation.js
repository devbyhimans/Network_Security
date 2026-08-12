/* ════════════════════════════════════════════════════════
   Experiment 18 – Docker Network Security Lab (Firewall)
   ENHANCED Interactive Simulation — Teaching Mode
   Features: Step narration, tooltips, animated popups,
   packet labels, firewall visual, rule explanations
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

  const narrations = {
    setup: 'Step through Docker setup. Watch the network diagram as each container starts!',
    config: 'Activate the custom iptables firewall on the victim node. The script flushes default rules and applies selective ACCEPT/REJECT rules.',
    test: 'Send different types of traffic and watch in real time whether the firewall ACCEPTS or DROPS each packet.',
    capture: 'Review the firewall log — shows which packets were allowed through and which were blocked.',
    report: 'Review the full experiment results, firewall rules, and learning outcomes.',
  };
  if (narrations[tabId]) setNarration(narrations[tabId], tabId === 'test' ? 'scan' : 'info');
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
//  TEACHING POPUP SYSTEM
// ════════════════════════════════════════════════════════
let popupQueue = [];
let popupShowing = false;

function showTeachingPopup(title, body, color = '#06b6d4') {
  popupQueue.push({ title, body, color });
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
//  NARRATION BOX
// ════════════════════════════════════════════════════════
function setNarration(text, type = 'info') {
  const box = document.getElementById('narrationBox');
  const icons = { info: '📖', warn: '⚠️', attack: '🔥', success: '✅', scan: '🛡️', fw: '🛡️' };
  const colors = { info: '#06b6d4', warn: '#f59e0b', attack: '#ef4444', success: '#22c55e', scan: '#8b5cf6', fw: '#06b6d4' };
  box.style.borderColor = colors[type] || colors.info;
  box.style.color = colors[type] || colors.info;
  box.innerHTML = `<span style="margin-right:0.5rem">${icons[type]||'📖'}</span>${text}`;
  box.style.display = 'flex';
}

// ════════════════════════════════════════════════════════
//  PACKET ANIMATION (Enhanced — color-coded + labels)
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
    dot.style.width = '12px';
    dot.style.height = '12px';
    dot.style.borderRadius = '50%';
    dot.style.background = isAllowed === null ? '#06b6d4' : (isAllowed ? '#22c55e' : '#ef4444');
    dot.style.boxShadow = `0 0 10px ${isAllowed === null ? '#06b6d4' : (isAllowed ? '#22c55e' : '#ef4444')}`;
    dot.style.zIndex = '20';
    dot.style.transition = 'background 0.3s';

    // Packet label
    const lbl = document.createElement('div');
    lbl.style.cssText = `
      position:absolute; top:-18px; left:50%; transform:translateX(-50%);
      font-size:9px; font-family:'JetBrains Mono',monospace;
      color:#fff; background:rgba(0,0,0,0.75);
      padding:1px 4px; border-radius:3px; white-space:nowrap;
      pointer-events:none;
    `;
    lbl.textContent = type.toUpperCase();
    dot.appendChild(lbl);

    const top = randInt(25, 75);
    dot.style.top = `${top}%`;
    dot.style.left = '0px';
    container.appendChild(dot);

    let pos = 0;
    const speed = 4;
    const fwPos = laneWidth - 30; // where the "firewall wall" is
    let hitFw = false;

    const interval = setInterval(() => {
      pos += speed;
      dot.style.left = pos + 'px';

      // Hit firewall position
      if (pos > fwPos && !hitFw && state.firewallActive) {
        hitFw = true;
        const fwWall = document.getElementById('fwWall');
        if (isAllowed) {
          // Green flash — packet passes
          dot.style.background = '#22c55e';
          dot.style.boxShadow = '0 0 16px #22c55e';
          lbl.textContent = '✅ PASS';
          if(fwWall) {
            fwWall.style.background = '#22c55e';
            fwWall.style.boxShadow = '0 0 20px #22c55e';
            setTimeout(() => {
              fwWall.style.background = '';
              fwWall.style.boxShadow = '';
            }, 400);
          }
        } else {
          // Red flash — packet dropped
          dot.style.background = '#ef4444';
          dot.style.boxShadow = '0 0 20px #ef4444';
          lbl.textContent = '❌ DROP';
          if(fwWall) {
            fwWall.classList.add('active');
            setTimeout(() => fwWall.classList.remove('active'), 400);
          }
          // Show "blocked" explosion
          const boom = document.createElement('div');
          boom.style.cssText = `
            position:absolute;top:${top}%;left:${pos}px;
            color:#ef4444;font-size:1rem;pointer-events:none;
            animation:boomFade 0.6s ease forwards;z-index:99;
          `;
          boom.textContent = '💥';
          container.appendChild(boom);
          setTimeout(() => boom.remove(), 700);
        }
      }

      if (pos > laneWidth) {
        clearInterval(interval);
        dot.remove();
        resolve();
      }

      if (!isAllowed && hitFw && pos > fwPos + 20) {
        // Stop dropped packet at the wall
        clearInterval(interval);
        setTimeout(() => { dot.remove(); resolve(); }, 400);
      }
    }, 16);
  });
}

// ════════════════════════════════════════════════════════
//  SETUP TERMINAL
// ════════════════════════════════════════════════════════
const setupOutputMap = {
  1: {
    popup: {
      title: 'Step 1: Creating an Isolated Lab Network',
      body: `A <b>Docker bridge network</b> is a private virtual LAN connecting your containers.<br><br>
             <code>--subnet=10.0.0.0/24</code> → 254 usable IPs on this virtual network.<br><br>
             🔒 Completely isolated — firewall experiments will not affect real systems!`,
      color: '#06b6d4'
    },
    lines: [
      { cls: 'cmd', text: '$ docker network create --subnet=10.0.0.0/24 lab_net' },
      { cls: 'out', text: '──────────────────────────────────────────────────────' },
      { cls: 'out', text: '[+] Creating bridge network: lab_net' },
      { cls: 'out', text: '    • Driver  : bridge' },
      { cls: 'out', text: '    • Subnet  : 10.0.0.0/24' },
      { cls: 'out', text: '    • Gateway : 10.0.0.1' },
      { cls: 'out', text: '    • ID      : 3a8f7d2c9b1e4f5a6b7c8d9e0f1a2b3c4d5e6f7a' },
      { cls: 'success', text: '[✔] lab_net created. Containers will be isolated from internet.' },
    ]
  },
  2: {
    popup: {
      title: 'Step 2: Victim Container with NET_ADMIN',
      body: `The victim will <b>run the firewall</b> (iptables), so it needs the <code>NET_ADMIN</code> Linux capability.<br><br>
             Without <code>NET_ADMIN</code>, the container cannot modify iptables rules — the kernel blocks it.<br><br>
             🛡️ In real systems, only root/admin users can change firewall rules — this simulates that.`,
      color: '#06b6d4'
    },
    lines: [
      { cls: 'cmd', text: '$ docker run --name victim_node --network lab_net --ip 10.0.0.8 --cap-add=NET_ADMIN ubuntu:latest bash' },
      { cls: 'out', text: '──────────────────────────────────────────────────────' },
      { cls: 'out', text: '[*] Pulling ubuntu:latest...' },
      { cls: 'out', text: '    Layers downloaded: 3/3 [██████████] 31.4MB' },
      { cls: 'out', text: '' },
      { cls: 'out', text: '[*] Starting victim_node...' },
      { cls: 'out', text: '    • IP Address : 10.0.0.8  (static)' },
      { cls: 'out', text: '    • Capability : NET_ADMIN ← can modify iptables rules!' },
      { cls: 'success', text: '[✔] victim_node running. Ready for iptables configuration.' },
    ]
  },
  3: {
    popup: {
      title: 'Step 3: Installing iptables on Victim',
      body: `<b>iptables</b> is Linux's built-in packet filtering firewall.<br><br>
             It works by inspecting each packet and matching it against a list of <b>rules</b> in order:<br>
             - If a rule MATCHES → apply the target (ACCEPT, DROP, REJECT)<br>
             - If NO rule matches → apply the <b>default policy</b><br><br>
             🛡️ We'll configure it to ACCEPT only specific safe traffic and REJECT everything else!`,
      color: '#8b5cf6'
    },
    lines: [
      { cls: 'cmd', text: 'root@victim_node:/# apt install -y iptables iputils-ping netcat-openbsd' },
      { cls: 'out', text: 'Reading package lists... Done' },
      { cls: 'out', text: 'Building dependency tree... Done' },
      { cls: 'out', text: '' },
      { cls: 'out', text: 'Installing packages:' },
      { cls: 'out', text: '  iptables         (1.8.7-1ubuntu5)  [██████████] OK  ← Firewall' },
      { cls: 'out', text: '  iputils-ping     (3:20211215)      [██████████] OK  ← ping' },
      { cls: 'out', text: '  netcat-openbsd   (1.218-4)         [██████████] OK  ← nc' },
      { cls: 'success', text: '[✔] iptables installed. Now victim can run firewall rules!' },
    ]
  },
  4: {
    popup: {
      title: 'Step 4: Attacker Container',
      body: `The attacker container will be our <b>test client</b> — sending different types of traffic to see what the firewall allows or blocks.<br><br>
             It does NOT need NET_ADMIN (it's not running the firewall).<br><br>
             🧪 We'll test: ping, SSH, HTTP, Telnet, DNS — to see which get through!`,
      color: '#ef4444'
    },
    lines: [
      { cls: 'cmd', text: '$ docker run --name attacker_node --network lab_net --ip 10.0.0.3 ubuntu:latest bash' },
      { cls: 'out', text: '──────────────────────────────────────────────────────' },
      { cls: 'out', text: '[*] Starting attacker_node...' },
      { cls: 'out', text: '    • Name       : attacker_node' },
      { cls: 'out', text: '    • IP Address : 10.0.0.3  (static)' },
      { cls: 'out', text: '    • Role       : Test client — sends test traffic to victim' },
      { cls: 'success', text: '[✔] attacker_node running.' },
    ]
  },
  5: {
    popup: {
      title: 'Step 5: Installing Test Tools on Attacker',
      body: `Basic network tools for testing the firewall:<br><br>
             • <code>ping</code> — sends ICMP Echo Request (tests ICMP rule)<br>
             • <code>netcat (nc)</code> — generic TCP/UDP connector; tests specific ports<br><br>
             We'll use these to send traffic to the victim and see if it gets through the firewall!`,
      color: '#06b6d4'
    },
    lines: [
      { cls: 'cmd', text: 'root@attacker_node:/# apt install -y iputils-ping netcat-openbsd' },
      { cls: 'out', text: 'Reading package lists... Done' },
      { cls: 'out', text: '' },
      { cls: 'out', text: 'Installing packages:' },
      { cls: 'out', text: '  iputils-ping    (3:20211215)  [██████████] OK' },
      { cls: 'out', text: '  netcat-openbsd  (1.218-4)     [██████████] OK' },
      { cls: 'success', text: '[✔] Test tools ready. Attacker can now probe the firewall.' },
    ]
  },
  6: {
    popup: {
      title: 'Step 6: Verifying Default iptables Rules',
      body: `Before running our script, we check the <b>current firewall state</b>.<br><br>
             Default iptables has 3 chains:<br>
             • <b>INPUT</b> — traffic coming INTO this machine<br>
             • <b>FORWARD</b> — traffic passing THROUGH this machine<br>
             • <b>OUTPUT</b> — traffic leaving this machine<br><br>
             Default policy = <b>ACCEPT</b> → everything is allowed right now.<br>
             We'll change this with our myfirewall.sh script!`,
      color: '#8b5cf6'
    },
    lines: [
      { cls: 'cmd', text: 'root@victim_node:/# iptables -L' },
      { cls: 'out', text: '────── Default iptables rules (before our script) ──────' },
      { cls: 'out', text: 'Chain INPUT (policy ACCEPT)    ← allows everything in!' },
      { cls: 'out', text: 'target     prot opt source               destination' },
      { cls: 'out', text: '' },
      { cls: 'out', text: 'Chain FORWARD (policy ACCEPT)  ← allows forwarding!' },
      { cls: 'out', text: 'target     prot opt source               destination' },
      { cls: 'out', text: '' },
      { cls: 'out', text: 'Chain OUTPUT (policy ACCEPT)   ← allows everything out!' },
      { cls: 'out', text: 'target     prot opt source               destination' },
      { cls: 'out', text: '' },
      { cls: 'warn', text: '[!] All chains = ACCEPT. No filtering yet — firewall not active.' },
      { cls: 'success', text: '[✔] Baseline recorded. Now go to Config Firewall tab →' },
    ]
  }
};

async function runSetupCmd(btn, stepNum) {
  const item = btn.closest('.cmd-item');
  if (item.classList.contains('done') || item.classList.contains('running')) return;

  const entry = setupOutputMap[stepNum] || { lines: [] };
  item.classList.add('running');
  btn.textContent = '⏳ Running';
  btn.classList.add('done');

  // Show teaching popup
  if (entry.popup) {
    showTeachingPopup(entry.popup.title, entry.popup.body, entry.popup.color, 6000);
  }

  const body = document.getElementById('setupTerminalBody');

  for (const line of entry.lines) {
    await sleep(randInt(250, 450));
    const div = document.createElement('div');
    div.className = 'term-line ' + line.cls;
    div.textContent = line.text;
    body.appendChild(div);
    body.scrollTop = body.scrollHeight;
  }

  // Visual effects on node diagram
  if (stepNum === 2) {
    document.getElementById('victimCard').classList.add('active');
    document.getElementById('victimIndicator').classList.add('on');
    setNarration('🖥️ Victim container is ONLINE at 10.0.0.8. It has the NET_ADMIN capability — it can run iptables rules!', 'success');
  }
  if (stepNum === 4) {
    document.getElementById('attackerCard').classList.add('active');
    document.getElementById('attackerIndicator').classList.add('on');
    setNarration('💻 Attacker container is ONLINE at 10.0.0.3. It will send test traffic to probe the victim firewall.', 'info');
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
    fin.textContent = '✓ Lab setup done! Now go to "Config Firewall" tab to activate rules.';
    body.appendChild(fin);
    body.scrollTop = body.scrollHeight;
    setNarration('🎉 Lab ready! Now click "Config Firewall" tab to apply iptables rules. Then test traffic in the "Test Traffic" tab!', 'success');
    showTeachingPopup('Lab is Ready!',
      `Both containers are running:<br><br>
       <b>attacker_node</b> (10.0.0.3) 💻 — test traffic client<br>
       <b>victim_node</b> (10.0.0.8) 🛡️ — will have iptables firewall<br><br>
       <b>Next step:</b> Click "Config Firewall" → run <code>myfirewall.sh</code> to activate the custom ACCEPT/REJECT rules.<br><br>
       Then test different traffic types to see what the firewall blocks!`, '#22c55e', 7000);
  }

  updateStats();
}

// ════════════════════════════════════════════════════════
//  FIREWALL CONFIG
// ════════════════════════════════════════════════════════
async function activateFirewall() {
  if (!state.networkReady) {
    alert('Please complete all Setup steps first!');
    return;
  }
  const btn = document.getElementById('btn-fw-activate');
  btn.disabled = true;
  btn.innerHTML = '<span>⏳ Applying Rules...</span>';

  showTeachingPopup('What myfirewall.sh Does',
    `The script creates a custom chain <code>myfirewall.rules</code> and adds selective rules:<br><br>
     <b>ACCEPT rules:</b><br>
     • <code>-i lo</code> → loopback interface (always needed)<br>
     • <code>-p icmp</code> → ICMP (ping) — for diagnostics<br>
     • <code>-p tcp --dport 22</code> → SSH — admin access<br>
     • <code>-p tcp --dport 80</code> → HTTP — web traffic<br>
     • <code>-p tcp --dport 443</code> → HTTPS — secure web<br>
     • <code>-m state ESTABLISHED,RELATED</code> → stateful (reply packets)<br><br>
     <b>REJECT rule:</b> Everything else → <code>icmp-host-prohibited</code><br><br>
     This is the <b>Default Deny</b> (allowlist) security model!`, '#8b5cf6', 9000);
  setNarration('🛡️ Applying myfirewall.sh... Watch as iptables rules are added one by one. After this, only specific traffic will be allowed!', 'fw');

  const body = document.getElementById('fwTerminalBody');

  const lines = [
    { cls: 'cmd',     text: 'root@victim_node:~# ./myfirewall.sh' },
    { cls: 'out',     text: '──────────────────────────────────────────────────────' },
    { cls: 'out',     text: '[*] Flushing existing iptables rules...' },
    { cls: 'success', text: '    iptables -F → All rules cleared' },
    { cls: 'out',     text: '' },
    { cls: 'out',     text: '[*] Creating custom chain: myfirewall.rules' },
    { cls: 'success', text: '    iptables -N myfirewall.rules → Chain created' },
    { cls: 'out',     text: '' },
    { cls: 'out',     text: '[*] Adding ACCEPT rules...' },
    { cls: 'success', text: '    iptables -A myfirewall.rules -i lo -j ACCEPT' },
    { cls: 'out',     text: '    → Loopback traffic allowed (always required)' },
    { cls: 'success', text: '    iptables -A myfirewall.rules -p icmp -j ACCEPT' },
    { cls: 'out',     text: '    → ICMP (ping) allowed for diagnostics' },
    { cls: 'success', text: '    iptables -A myfirewall.rules -p tcp --dport 22 -j ACCEPT' },
    { cls: 'out',     text: '    → SSH (port 22) allowed for admin access' },
    { cls: 'success', text: '    iptables -A myfirewall.rules -p tcp --dport 80 -j ACCEPT' },
    { cls: 'out',     text: '    → HTTP (port 80) allowed for web browsing' },
    { cls: 'success', text: '    iptables -A myfirewall.rules -p tcp --dport 443 -j ACCEPT' },
    { cls: 'out',     text: '    → HTTPS (port 443) allowed for secure web' },
    { cls: 'success', text: '    iptables -A myfirewall.rules -m state --state ESTABLISHED,RELATED -j ACCEPT' },
    { cls: 'out',     text: '    → Stateful: reply packets to initiated connections always allowed' },
    { cls: 'out',     text: '' },
    { cls: 'out',     text: '[*] Adding DEFAULT DENY rule...' },
    { cls: 'warn',    text: '    iptables -A myfirewall.rules -j REJECT --reject-with icmp-host-prohibited' },
    { cls: 'out',     text: '    → ALL other traffic REJECTED (sends ICMP error back to sender)' },
    { cls: 'out',     text: '' },
    { cls: 'out',     text: '[*] Linking chain to INPUT and FORWARD...' },
    { cls: 'success', text: '    iptables -A INPUT -j myfirewall.rules' },
    { cls: 'success', text: '    iptables -A FORWARD -j myfirewall.rules' },
    { cls: 'out',     text: '' },
    { cls: 'success', text: '══════════════ FIREWALL ACTIVE ═══════════════' },
    { cls: 'success', text: '[✔] myfirewall.rules chain is now protecting victim_node!' },
    { cls: 'success', text: '[✔] Default policy: REJECT with icmp-host-prohibited' },
    { cls: 'success', text: '[✔] Go to "Test Traffic" tab to probe the firewall →' },
  ];

  for (const line of lines) {
    await sleep(randInt(200, 400));
    const div = document.createElement('div');
    div.className = 'term-line ' + line.cls;
    div.textContent = line.text;
    body.appendChild(div);
    body.scrollTop = body.scrollHeight;

    // Light up firewall wall on victim node as rules are added
    if (line.text.includes('ACCEPT') && line.cls === 'success') {
      document.getElementById('fwWall').style.opacity = '1';
      document.getElementById('fwWall').classList.add('allow');
      await sleep(100);
      document.getElementById('fwWall').classList.remove('allow');
    }
  }

  state.firewallActive = true;
  document.getElementById('fwWall').style.opacity = '1';
  document.getElementById('fwWall').classList.add('active');
  document.getElementById('statPhase').textContent = 'Firewall Active';
  setGlobalStatus('Firewall Active', 'done');
  btn.innerHTML = '<span>✅ Firewall Activated</span>';

  showTeachingPopup('Firewall is Active! 🛡️',
    `The custom <code>myfirewall.rules</code> chain is now protecting <b>victim_node</b>.<br><br>
     <b>Allowlist (ACCEPT):</b> lo, ICMP, TCP 22, 80, 443, VPN, ESTABLISHED<br>
     <b>Deny-all (REJECT):</b> Everything else<br><br>
     Now switch to <b>Test Traffic</b> to see which packets pass and which get blocked.<br><br>
     Watch the firewall wall in the network diagram — it will <span style="color:#22c55e">flash green</span> for ACCEPT and <span style="color:#ef4444">flash red</span> for REJECT!`, '#22c55e', 7000);
  setNarration('🛡️ Firewall is ACTIVE! Now go to "Test Traffic" tab to send packets and see which are allowed or blocked. Watch the firewall wall in the diagram!', 'success');
}

// ════════════════════════════════════════════════════════
//  TRAFFIC TESTING — With live narration per traffic type
// ════════════════════════════════════════════════════════
const trafficInfo = {
  icmp: {
    cmd: 'ping -c 1 10.0.0.8',
    expected: true,
    portInfo: 'ICMP',
    popup: {
      title: 'ICMP Ping — Expected: ACCEPT',
      body: `The firewall rule: <code>-p icmp -j ACCEPT</code><br><br>
             ICMP (Internet Control Message Protocol) is used for diagnostics — ping, traceroute.<br><br>
             ✅ Since we explicitly ACCEPT ICMP, the ping will succeed and we'll get a reply from the victim.`,
      color: '#22c55e'
    },
    successMsg: '64 bytes from 10.0.0.8: icmp_seq=1 ttl=64 time=0.08 ms  ✔ PONG!',
    failMsg: 'Request timeout for icmp_seq=1  (firewall blocking ICMP)',
    narration: '🟢 ICMP (ping) is ACCEPTED by iptables rule: -p icmp -j ACCEPT. Firewall lets it through!'
  },
  ssh: {
    cmd: 'nc -vz 10.0.0.8 22',
    expected: true,
    portInfo: 'TCP 22 (SSH)',
    popup: {
      title: 'SSH (TCP 22) — Expected: ACCEPT',
      body: `Rule: <code>-p tcp --dport 22 -j ACCEPT</code><br><br>
             SSH is the secure shell protocol — used for remote server administration.<br><br>
             ✅ We explicitly ACCEPT TCP port 22, so SSH connections are allowed through the firewall.`,
      color: '#22c55e'
    },
    successMsg: 'Connection to 10.0.0.8 22 port [tcp/ssh] succeeded!  ✔',
    failMsg: 'nc: connect to 10.0.0.8 port 22 failed: Connection refused',
    narration: '🟢 SSH (TCP 22) is ACCEPTED. Rule: -p tcp --dport 22 -j ACCEPT. Admin access is preserved!'
  },
  http: {
    cmd: 'nc -vz 10.0.0.8 80',
    expected: true,
    portInfo: 'TCP 80 (HTTP)',
    popup: {
      title: 'HTTP (TCP 80) — Expected: ACCEPT',
      body: `Rule: <code>-p tcp --dport 80 -j ACCEPT</code><br><br>
             HTTP is standard web traffic (port 80). We want web browsing to work.<br><br>
             ✅ TCP port 80 is explicitly allowed — web traffic passes through.`,
      color: '#22c55e'
    },
    successMsg: 'Connection to 10.0.0.8 80 port [tcp/http] succeeded!  ✔',
    failMsg: 'nc: connect to 10.0.0.8 port 80 failed',
    narration: '🟢 HTTP (TCP 80) is ACCEPTED. Rule: -p tcp --dport 80 -j ACCEPT. Web traffic allowed!'
  },
  https: {
    cmd: 'nc -vz 10.0.0.8 443',
    expected: true,
    portInfo: 'TCP 443 (HTTPS)',
    popup: {
      title: 'HTTPS (TCP 443) — Expected: ACCEPT',
      body: `Rule: <code>-p tcp --dport 443 -j ACCEPT</code><br><br>
             HTTPS is secure web traffic (TLS encrypted). Essential for secure browsing.<br><br>
             ✅ Port 443 is explicitly allowed alongside port 80 for complete web access.`,
      color: '#22c55e'
    },
    successMsg: 'Connection to 10.0.0.8 443 port [tcp/https] succeeded!  ✔',
    failMsg: 'nc: connect to 10.0.0.8 port 443 failed',
    narration: '🟢 HTTPS (TCP 443) is ACCEPTED. Rule: -p tcp --dport 443 -j ACCEPT. Secure web traffic allowed!'
  },
  telnet: {
    cmd: 'nc -vz 10.0.0.8 23',
    expected: false,
    portInfo: 'TCP 23 (Telnet)',
    popup: {
      title: 'Telnet (TCP 23) — Expected: REJECT',
      body: `Telnet is an <b>insecure</b> remote access protocol — all traffic is sent in plaintext!<br><br>
             There is <b>no explicit ACCEPT rule for port 23</b> in our firewall script.<br><br>
             ❌ The default REJECT rule catches it: <code>-j REJECT --reject-with icmp-host-prohibited</code><br><br>
             This is why we use SSH instead — it's encrypted!`,
      color: '#ef4444'
    },
    successMsg: 'Connection to 10.0.0.8 23 port [tcp/telnet] succeeded!',
    failMsg: 'nc: connect to 10.0.0.8 port 23 failed: No route to host (Host Prohibited)  ✔ BLOCKED!',
    narration: '🔴 Telnet (TCP 23) is REJECTED! No matching ACCEPT rule → default REJECT applies. Telnet is insecure — good that it\'s blocked!'
  },
  dns: {
    cmd: 'nc -vzu 10.0.0.8 53',
    expected: false,
    portInfo: 'UDP 53 (DNS)',
    popup: {
      title: 'DNS (UDP 53) — Expected: REJECT',
      body: `DNS queries use UDP port 53. Our firewall has no rule for this port.<br><br>
             ❌ The default REJECT rule catches it: <code>-j REJECT --reject-with icmp-host-prohibited</code><br><br>
             On a real server, you'd only allow DNS if you're running a DNS server.<br><br>
             Default Deny principle: <b>block everything not explicitly needed!</b>`,
      color: '#ef4444'
    },
    successMsg: 'Connection to 10.0.0.8 53 port [udp/domain] succeeded!',
    failMsg: 'nc: connect to 10.0.0.8 port 53 failed: No route to host (Host Prohibited)  ✔ BLOCKED!',
    narration: '🔴 DNS (UDP 53) is REJECTED! No ACCEPT rule for port 53 → default REJECT applies. Good — victim is not a DNS server!'
  },
};

async function sendTraffic() {
  if (!state.firewallActive) {
    alert('Please activate the firewall first in the "Config Firewall" tab!');
    return;
  }

  const typeStr = document.getElementById('trafficType').value;
  const info = trafficInfo[typeStr];
  const btn = document.getElementById('btn-send');
  btn.disabled = true;

  const body = document.getElementById('testTerminalBody');
  const capBody = document.getElementById('captureTableBody');

  // Clear empty row
  const emptyRow = capBody.querySelector('.empty-row');
  if (emptyRow) emptyRow.remove();

  // Show teaching popup about this traffic type
  if (info.popup) {
    showTeachingPopup(info.popup.title, info.popup.body, info.popup.color, 5000);
  }
  setNarration(info.narration, info.expected ? 'success' : 'attack');

  // Show command being typed
  const div1 = document.createElement('div');
  div1.className = 'term-line cmd';
  div1.textContent = 'root@attacker_node:~# ' + info.cmd;
  body.appendChild(div1);
  body.scrollTop = body.scrollHeight;

  // Show "sending..." hint
  const sendingDiv = document.createElement('div');
  sendingDiv.className = 'term-line out';
  sendingDiv.textContent = '  [Sending packet → firewall at 10.0.0.8...]';
  body.appendChild(sendingDiv);
  body.scrollTop = body.scrollHeight;

  state.packetsSent++;
  await animatePacket(typeStr, info.expected);

  // Remove "sending" and show result
  sendingDiv.remove();

  const div2 = document.createElement('div');
  if (info.expected) {
    state.allowed++;
    div2.className = 'term-line success';
    div2.textContent = info.successMsg;
  } else {
    state.dropped++;
    div2.className = 'term-line error';
    div2.style.color = '#ef4444';
    div2.textContent = info.failMsg;
  }
  body.appendChild(div2);

  // Add explanation comment
  const comment = document.createElement('div');
  comment.className = 'term-line out';
  comment.style.color = '#64748b';
  comment.style.fontSize = '0.7rem';
  const ruleText = info.expected
    ? `    ← Matched ACCEPT rule in myfirewall.rules`
    : `    ← No ACCEPT rule matched → default REJECT (icmp-host-prohibited)`;
  comment.textContent = ruleText;
  body.appendChild(comment);
  body.scrollTop = body.scrollHeight;

  // Add to log capture
  const tr = document.createElement('tr');
  tr.innerHTML = `
    <td>${nowStr()}</td>
    <td>10.0.0.3</td>
    <td>10.0.0.8</td>
    <td>${info.portInfo}</td>
    <td style="color: ${info.expected ? '#22c55e' : '#ef4444'}; font-weight:700">${info.expected ? '✅ ACCEPTED' : '❌ REJECTED'}</td>
    <td style="color:#64748b;font-size:0.72rem">${info.expected ? 'Matched explicit ACCEPT rule' : 'No ACCEPT rule → default REJECT'}</td>
  `;
  capBody.appendChild(tr);

  updateStats();
  btn.disabled = false;
}

// ─── Footer Time ─────────────────────────────────────────────
// (already set above)

// ─── Init ─────────────────────────────────────────────────────
setNarration('Welcome to Experiment 18 — iptables Firewall Rules! Click ▶ Run on each Setup step. Popups will explain each command and concept.', 'info');
