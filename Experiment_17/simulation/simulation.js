// simulation.js — DNS Spoofing Attack (Experiment 17)
// ENHANCED TEACHING MODE — Step annotations, popups, narration

/* ─── State ─── */
const state = {
  packetsSpoof: 0,
  txidAttempts: 0,
  txidHit: false,
  phase: 'idle',
  victimCached: 'legit',
  attackRunning: false,
  setupDone: [false, false, false, false, false],
};

/* ─── Helpers ─── */
const sleep = ms => new Promise(r => setTimeout(r, ms));

function $(id) { return document.getElementById(id); }

function updateStats() {
  $('stat-pkts').textContent = state.packetsSpoof;
  $('stat-txids').textContent = state.txidAttempts;
  $('stat-phase').textContent = state.phase;
  $('stat-cache').textContent = state.victimCached === 'legit' ? 'LEGIT' : 'POISONED ☠';
  const cv = $('stat-cache');
  cv.className = 'stat-value' + (state.victimCached === 'poisoned' ? ' danger' : ' success');
}

function addTermLine(termId, cls, text) {
  const t = $(termId);
  const div = document.createElement('div');
  div.className = 'term-line';
  div.innerHTML = `<span class="${cls}">${text}</span>`;
  t.appendChild(div);
  t.scrollTop = t.scrollHeight;
}

function clearTerm(id) {
  const t = $(id);
  const bar = t.querySelector('.terminal-bar');
  t.innerHTML = '';
  if (bar) t.prepend(bar);
}

function animatePacket(laneId, type, directionRight = true) {
  const lane = $(laneId);
  if (!lane) return;
  const dot = document.createElement('div');
  dot.className = 'packet-dot ' + type;
  dot.style.left = directionRight ? '0' : 'calc(100% - 10px)';
  lane.appendChild(dot);
  const laneW = lane.offsetWidth;
  let pos = directionRight ? 0 : laneW - 10;
  const step = directionRight ? 5 : -5;
  const end = directionRight ? laneW - 10 : 0;
  const iv = setInterval(() => {
    pos += step;
    dot.style.left = pos + 'px';
    if ((directionRight && pos >= end) || (!directionRight && pos <= end)) {
      clearInterval(iv);
      dot.remove();
    }
  }, 12);
}

function setNodeStatus(id, status) {
  const el = $(id);
  if (el) { el.className = 'node-status ' + status; }
}

function setNodeStressed(id, on) {
  const el = $(id);
  if (!el) return;
  if (on) el.closest('.node-card').classList.add('stressed');
  else el.closest('.node-card').classList.remove('stressed');
}

function setNodeActive(id, on) {
  const el = $(id);
  if (!el) return;
  const card = el.closest('.node-card');
  if (on) card.classList.add('active-node');
  else card.classList.remove('active-node');
}

function updateMeter(id, pct) {
  const el = $(id);
  if (el) el.style.width = pct + '%';
}

function highlightDnsStep(idx) {
  document.querySelectorAll('.dns-step').forEach((s, i) => {
    s.className = 'dns-step' + (i === idx ? ' active-step' : '');
  });
}

function poisonDnsStep(idx) {
  document.querySelectorAll('.dns-step').forEach((s, i) => {
    if (i === idx) s.className = 'dns-step danger-step';
  });
}

/* ══════════════════════════════════════════════════════
   TEACHING POPUP SYSTEM
══════════════════════════════════════════════════════ */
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

  const overlay = $('teachingOverlay');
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
  const overlay = $('teachingOverlay');
  overlay.style.display = 'none';
  popupShowing = false;
  // Show next queued popup if any
  if (popupQueue.length > 0) drainPopupQueue();
}

/* ══════════════════════════════════════════════════════
   NARRATION BOX
══════════════════════════════════════════════════════ */
function setNarration(text, type = 'info') {
  const box = $('narrationBox');
  const icons = { info: '📖', warn: '⚠️', attack: '☠️', success: '✅', scan: '🔍', dns: '🌐' };
  const colors = { info: '#06b6d4', warn: '#f59e0b', attack: '#ef4444', success: '#22c55e', scan: '#8b5cf6', dns: '#06b6d4' };
  box.style.borderColor = colors[type] || colors.info;
  box.style.color = colors[type] || colors.info;
  box.innerHTML = `<span style="margin-right:0.5rem">${icons[type]||'📖'}</span>${text}`;
  box.style.display = 'flex';
}

/* ─── Tabs ─── */
function switchTab(tab) {
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.id === 'tab-' + tab));

  // Show context narration per tab
  const narrations = {
    setup: 'Step through the Docker setup to create an isolated lab with an attacker and a victim running a DNS resolver.',
    recon: '🔍 Reconnaissance: We probe the victim\'s DNS port (53/UDP) and resolve the target domain to find the legitimate IP address.',
    attack: '☠️ Attack Phase: We flood the victim\'s DNS resolver with spoofed DNS response packets covering many Transaction IDs.',
    capture: '📡 Packet Capture: tcpdump shows spoofed DNS packets arriving. Notice the source IP is spoofed as the legit DNS server!',
    report: '📋 Review the full experiment results and learning outcomes.',
  };
  if (narrations[tab]) setNarration(narrations[tab], tab === 'attack' ? 'attack' : tab === 'recon' ? 'scan' : 'info');
}
document.querySelectorAll('.tab-btn').forEach(b => b.addEventListener('click', () => switchTab(b.dataset.tab)));

/* ─── SETUP TAB ─── */
const setupSteps = [
  {
    desc: "Create isolated Docker bridge network (10.0.0.0/24)",
    code: "docker network create --subnet=10.0.0.0/24 lab_net",
    popup: {
      title: "Step 1: Creating an Isolated Lab Network",
      body: `A <b>Docker bridge network</b> is like a private virtual LAN — only your containers can communicate on it.<br><br>
             <code>--subnet=10.0.0.0/24</code> = IPs 10.0.0.1 to 10.0.0.254 are available.<br><br>
             🔒 <b>Completely isolated from the internet</b> — safe to run DNS spoofing attacks without affecting real networks!`,
      color: '#06b6d4'
    },
    lines: [
      ["term-info", "PS C:\\> docker network create --subnet=10.0.0.0/24 lab_net"],
      ["term-out",  "──────────────────────────────────────────────────────"],
      ["term-out",  "[+] Creating bridge network: lab_net"],
      ["term-out",  "    • Driver   : bridge"],
      ["term-out",  "    • Subnet   : 10.0.0.0/24"],
      ["term-out",  "    • Gateway  : 10.0.0.1"],
      ["term-out",  "    • Network ID: 7e3a4f0c2b1d9a5c6d7e8f0a1b2c3d4e5f6a7b8c"],
      ["term-ok",   "[✔] Network lab_net created — containers isolated from internet."],
    ],
    nodeUp: "nd-net"
  },
  {
    desc: "Launch victim node (Ubuntu + bind9 DNS resolver)",
    code: "docker run -d --name victim_node --network lab_net --ip 10.0.0.8 ubuntu:latest bash",
    popup: {
      title: "Step 2: Launching the Victim DNS Resolver",
      body: `The victim is a computer running a <b>DNS resolver (bind9)</b>.<br><br>
             When any user types a domain name, the resolver queries external DNS servers and <b>caches the result</b> locally.<br><br>
             🎯 Our attack targets this <b>DNS cache</b> — we want to replace the legitimate IP with our rogue IP so the victim gets redirected to our server!`,
      color: '#8b5cf6'
    },
    lines: [
      ["term-info", "PS C:\\> docker run -d --name victim_node --network lab_net --ip 10.0.0.8 ubuntu:latest bash"],
      ["term-out",  "──────────────────────────────────────────────────────"],
      ["term-out",  "[*] Pulling ubuntu:latest from Docker Hub..."],
      ["term-out",  "    8a3cdc4d1ad3: Pull complete  [██████████] 29.9MB"],
      ["term-out",  "    6f94b6b30b3b: Pull complete  [██████████] 1.5kB"],
      ["term-out",  "    Status: Downloaded newer image for ubuntu:latest"],
      ["term-out",  ""],
      ["term-out",  "[*] Starting victim_node..."],
      ["term-out",  "    • Name       : victim_node"],
      ["term-out",  "    • IP Address : 10.0.0.8  (static)"],
      ["term-out",  "    • Network    : lab_net (10.0.0.0/24)"],
      ["term-out",  "[*] Installing bind9 DNS resolver..."],
      ["term-out",  "    bind9 (1:9.18.12)            [██████████] OK"],
      ["term-ok",   "[✔] victim_node running — bind9 DNS resolver active on 53/UDP"],
    ],
    nodeUp: "ns-victim"
  },
  {
    desc: "Launch attacker node (NET_RAW + NET_ADMIN capabilities)",
    code: "docker run -d --name attacker_node --network lab_net --ip 10.0.0.3 \\\n  --cap-add=NET_RAW --cap-add=NET_ADMIN ubuntu:latest bash",
    popup: {
      title: "Step 3: Launching the Attacker with Raw Socket Access",
      body: `The attacker needs <b>special Linux capabilities</b> to craft forged packets:<br><br>
             • <code>NET_RAW</code> → allows <b>raw socket access</b> — can forge any IP header field, including the source IP<br>
             • <code>NET_ADMIN</code> → allows network interface manipulation<br><br>
             ⚠️ Without <code>NET_RAW</code>, the OS prevents IP spoofing. This is what makes DNS spoofing possible!`,
      color: '#ef4444'
    },
    lines: [
      ["term-info", "PS C:\\> docker run -d --name attacker_node --network lab_net --ip 10.0.0.3 `"],
      ["term-info", "         --cap-add=NET_RAW --cap-add=NET_ADMIN ubuntu:latest bash"],
      ["term-out",  "──────────────────────────────────────────────────────"],
      ["term-out",  "[*] Starting attacker_node with elevated capabilities..."],
      ["term-out",  "    • Name       : attacker_node"],
      ["term-out",  "    • IP Address : 10.0.0.3  (static)"],
      ["term-warn", "    • Cap: NET_RAW   → raw socket access (can forge any IP source!)"],
      ["term-warn", "    • Cap: NET_ADMIN → network interface manipulation"],
      ["term-ok",   "[✔] attacker_node running with raw socket capability."],
    ],
    nodeUp: "ns-attacker"
  },
  {
    desc: "Install Perl modules (Net::DNS, Net::RawIP) on attacker",
    code: "docker exec attacker_node bash -c \"apt-get install -y libnet-dns-perl libnet-rawip-perl\"",
    popup: {
      title: "Step 4: Installing DNS Spoofing Libraries",
      body: `We install two Perl libraries to craft DNS packets:<br><br>
             • <b>Net::DNS</b> — builds properly encoded DNS response packets (with correct domain encoding, answer records, etc.)<br>
             • <b>Net::RawIP</b> — sends the DNS packet inside a raw UDP datagram with a <b>spoofed source IP</b> (impersonating the legit DNS server)<br><br>
             🔑 Together they let us send a packet that looks exactly like it came from the real DNS server!`,
      color: '#06b6d4'
    },
    lines: [
      ["term-info", "PS C:\\> docker exec attacker_node bash -c \"apt-get install -y libnet-dns-perl libnet-rawip-perl\""],
      ["term-out",  "──────────────────────────────────────────────────────"],
      ["term-out",  "root@attacker_node:/# apt-get install -y libnet-dns-perl libnet-rawip-perl"],
      ["term-out",  "Reading package lists... Done"],
      ["term-out",  "Building dependency tree... Done"],
      ["term-out",  ""],
      ["term-out",  "Installing packages:"],
      ["term-out",  "  libnet-dns-perl   (1.36-1)  [██████████] OK  ← builds DNS response packets"],
      ["term-out",  "  libnet-rawip-perl (0.25-5)  [██████████] OK  ← forges source IP in UDP"],
      ["term-ok",   "[✔] Net::DNS installed — can encode DNS query/response packets."],
      ["term-ok",   "[✔] Net::RawIP installed — can spoof ANY source IP address!"],
    ],
    nodeUp: null
  },
  {
    desc: "Copy spoofing scripts into attacker container",
    code: "docker cp dns_fake_response.pl attacker_node:/root/\ndocker cp dns_spoofing_attack.pl attacker_node:/root/",
    popup: {
      title: "Step 5: Uploading Attack Scripts",
      body: `Two Perl scripts are copied to the attacker:<br><br>
             <b>dns_spoofing_attack.pl</b>: The main attack script. Floods the victim resolver with DNS A-record responses using Transaction IDs 20–22, with rogue IP in the answer section.<br><br>
             <b>dns_fake_response.pl</b>: A supplementary script that floods TxIDs 34000–34001 at 1-second intervals.<br><br>
             🎯 The goal is to send a response that matches the TxID of a pending victim query BEFORE the real DNS server responds!`,
      color: '#22c55e'
    },
    lines: [
      ["term-info", "PS C:\\> docker cp dns_fake_response.pl attacker_node:/root/"],
      ["term-ok",   "[✔] dns_fake_response.pl → attacker_node:/root/  (4.3 KB)"],
      ["term-out",  "    Purpose: Floods TxID 34000–34001 with forged A-record responses"],
      ["term-info", "PS C:\\> docker cp dns_spoofing_attack.pl attacker_node:/root/"],
      ["term-ok",   "[✔] dns_spoofing_attack.pl → attacker_node:/root/  (2.9 KB)"],
      ["term-out",  "    Purpose: Core DNS spoof — forges A-records pointing to 192.168.1.101"],
      ["term-ok",   "[✔] All scripts ready. Lab setup complete! → Go to Recon tab"],
    ],
    nodeUp: null
  },
];

async function runSetupStep(idx) {
  const btn = $('setup-btn-' + idx);
  const item = $('setup-item-' + idx);
  const step = setupSteps[idx];
  if (state.setupDone[idx]) return;
  btn.disabled = true;
  item.classList.add('running');
  state.phase = 'SETUP ' + (idx + 1) + '/5';
  updateStats();

  // Show popup if available
  if (step.popup) {
    showTeachingPopup(step.popup.title, step.popup.body, step.popup.color, 6000);
  }

  for (const [cls, txt] of step.lines) {
    await sleep(500);
    addTermLine('setup-term', cls, txt);
  }
  await sleep(400);
  item.classList.remove('running');
  item.classList.add('done');
  item.querySelector('.cmd-num').textContent = '✓';
  state.setupDone[idx] = true;

  if (step.nodeUp) { setNodeStatus(step.nodeUp, 'up'); }
  if (idx === 4) {
    state.phase = 'READY';
    setNodeStatus('ns-attacker', 'up');
    setNodeStatus('ns-victim', 'up');
    setNarration('🎉 Lab is fully set up! Now click the "Recon" tab to probe the victim\'s DNS service.', 'success');
    showTeachingPopup('Lab Ready!',
      `Your DNS spoofing lab is configured:<br><br>
       <b>attacker_node</b> (10.0.0.3) 💻 — has Net::DNS, Net::RawIP scripts<br>
       <b>victim_node</b> (10.0.0.8) 🖥️ — running bind9 DNS resolver on port 53<br><br>
       <b>Phase 1 → Recon:</b> Probe victim's DNS to find the real IP of moonshine.ecn.purdue.edu<br>
       <b>Phase 2 → Attack:</b> Flood resolver with spoofed responses to poison the cache!`, '#22c55e', 7000);
  }
  updateStats();
}

// wire setup buttons
for (let i = 0; i < 5; i++) {
  $('setup-btn-' + i).addEventListener('click', () => runSetupStep(i));
}
$('run-all-setup').addEventListener('click', async () => {
  for (let i = 0; i < 5; i++) {
    if (!state.setupDone[i]) await runSetupStep(i);
  }
});

/* ─── RECON TAB ─── */
async function startRecon() {
  if ($('recon-running').style.display !== 'none') return;
  clearTerm('recon-term');
  $('recon-running').style.display = 'block';
  const victimIP = $('recon-victim-ip').value || '10.0.0.8';
  const domain   = $('recon-domain').value || 'moonshine.ecn.purdue.edu';
  state.phase = 'RECON';
  updateStats();

  showTeachingPopup('Reconnaissance: Finding the Target',
    `Before the attack, we need two pieces of information:<br><br>
     1. <b>Is port 53/UDP open?</b> We use <code>nmap</code> to check if the victim's DNS resolver is reachable.<br>
     2. <b>What is the real IP of the target domain?</b> We use <code>dig</code> to query the victim and see its legitimate cached response.<br><br>
     🔍 This tells us what TxID the resolver will use and what IP we need to replace!`, '#8b5cf6', 7000);
  setNarration(`🔍 Reconnaissance started. Probing victim's DNS service at ${victimIP}...`, 'scan');

  const steps = [
    ['term-prompt', `root@attacker_node:~# `, 'term-cmd', `nmap -sU -p 53 ${victimIP}`],
    ['term-out', 'Starting Nmap 7.94 scan...'],
    ['term-out', `Scanning ${victimIP} [1 port]`],
    ['term-ok',  `53/udp open | filtered domain  ← DNS is accessible!`],
    ['term-out', ''],
    ['term-out', '─── Now query the victim resolver to get legitimate DNS answer ───'],
    ['term-prompt', `root@attacker_node:~# `, 'term-cmd', `dig @${victimIP} ${domain}`],
    ['term-out', `; <<>> DiG 9.18.1 <<>> @${victimIP} ${domain}`],
    ['term-out', `;; QUESTION SECTION:`],
    ['term-out', `;${domain}.  IN A`],
    ['term-out', ''],
    ['term-out', `;; ANSWER SECTION:`],
    ['term-ok',  `${domain}. 86400 IN A  128.46.188.56   ← LEGITIMATE IP`],
    ['term-out', ''],
    ['term-out', `;; Query time: 14 msec | SERVER: ${victimIP}#53`],
    ['term-warn', `⚠  Victim resolver uses UDP port 53 — DNS spoofing attack vector confirmed!`],
    ['term-info', `→ Target domain: ${domain}`],
    ['term-info', `→ Legitimate IP: 128.46.188.56 (we will replace this with 192.168.1.101)`],
    ['term-info', `→ Attack: flood TxIDs 20–22 before legit server responds`],
  ];

  // Highlight step 0 and 1 in flow diagram
  highlightDnsStep(0);

  for (const args of steps) {
    await sleep(420);
    if (args.length === 4) {
      const d = document.createElement('div');
      d.className = 'term-line';
      d.innerHTML = `<span class="${args[0]}">${args[1]}</span><span class="${args[2]}">${args[3]}</span>`;
      $('recon-term').appendChild(d);
      $('recon-term').scrollTop = $('recon-term').scrollHeight;
    } else {
      addTermLine('recon-term', args[0], args[1]);
    }
    // animate DNS query packet
    if (args[1] && args[1].includes('DiG')) {
      animatePacket('lane1', 'dns-query', true);
      setNarration(`📨 DNS query sent to ${victimIP}:53 asking for the IP of ${domain}. Waiting for response...`, 'dns');
    }
    if (args[1] && args[1].includes('128.46.188.56')) {
      animatePacket('lane1', 'dns-legit', false);
      setNarration(`✅ Legit DNS response received: ${domain} = 128.46.188.56. Now we know the target — we'll replace this IP with our rogue IP 192.168.1.101!`, 'success');
      highlightDnsStep(1);
    }
  }

  $('recon-result').style.display = 'block';
  $('recon-running').style.display = 'none';
  state.phase = 'RECON DONE';
  updateStats();

  showTeachingPopup('Recon Complete!',
    `We now have all the information needed for the attack:<br><br>
     ✅ DNS port 53/UDP is <b>open and listening</b><br>
     ✅ Domain: <code>${domain}</code><br>
     ✅ Legit IP: <b>128.46.188.56</b><br>
     ✅ Rogue IP (our server): <b>192.168.1.101</b><br><br>
     Now go to the <b>Attack</b> tab to start flooding the resolver with forged responses!`, '#22c55e', 6000);
  setNarration('✅ Recon done! Now switch to the Attack tab to flood the resolver with spoofed DNS responses.', 'success');
}
$('btn-start-recon').addEventListener('click', startRecon);

/* ─── ATTACK TAB ─── */
let attackTimer = null;
let graphBars = [];

function buildGraph() {
  const g = $('attack-graph');
  g.innerHTML = '';
  graphBars = [];
  for (let i = 0; i < 40; i++) {
    const b = document.createElement('div');
    b.className = 'graph-bar';
    b.style.height = '2px';
    g.appendChild(b);
    graphBars.push(b);
  }
}
buildGraph();

function pushGraphBar(h) {
  graphBars.shift();
  const b = document.createElement('div');
  b.className = 'graph-bar';
  b.style.height = Math.min(h, 68) + 'px';
  $('attack-graph').appendChild(b);
  graphBars.push(b);
}

async function runAttack() {
  if (state.attackRunning) return;
  state.attackRunning = true;
  state.packetsSpoof = 0;
  state.txidAttempts = 0;
  state.txidHit = false;
  state.victimCached = 'legit';
  clearTerm('attack-term');
  buildGraph();

  const firstId  = parseInt($('cfg-first-id').value) || 20;
  const lastId   = parseInt($('cfg-last-id').value) || 22;
  const interval = parseFloat($('cfg-interval').value) || 0.001;
  const repeats  = parseInt($('cfg-repeats').value) || 3;
  const srcIP    = $('cfg-src-ip').value || '192.168.1.105';
  const destIP   = $('cfg-dest-ip').value || '192.168.1.100';
  const rougeIP  = $('cfg-rouge-ip').value || '192.168.1.101';
  const domain   = $('cfg-domain').value || 'moonshine.ecn.purdue.edu';

  state.phase = 'ATTACK';
  updateStats();
  setNodeActive('ns-attacker', true);

  showTeachingPopup('How DNS Cache Poisoning Works',
    `<b>Key insight:</b> DNS uses UDP — no authentication, no verification!<br><br>
     The victim sends a query and waits for a response. It accepts the <b>FIRST response</b> that matches the Transaction ID (TxID).<br><br>
     Our attack:<br>
     1. Send queries from victim<br>
     2. <b>Flood victim with forged responses</b> covering TxIDs ${firstId}–${lastId}<br>
     3. If our spoofed response arrives <b>before the real DNS server</b>, the cache is poisoned!<br><br>
     This is a <b>Birthday Attack / Race Condition</b>!`, '#ef4444', 8000);
  setNarration(`☠️ DNS Spoofing attack started! Flooding victim resolver at ${destIP} with forged responses covering TxIDs ${firstId}–${lastId}, all pointing ${domain} to rogue IP ${rougeIP}`, 'attack');

  // Terminal header
  addTermLine('attack-term', 'term-prompt', `root@attacker_node:~# perl dns_spoofing_attack.pl`);
  await sleep(400);
  addTermLine('attack-term', 'term-out', `[*] DNS Spoofing Attack — dns_spoofing_attack.pl`);
  await sleep(300);
  addTermLine('attack-term', 'term-out', `[*] Spoofed Source IP (impersonate legit DNS): ${srcIP}`);
  await sleep(200);
  addTermLine('attack-term', 'term-out', `[*] Victim Resolver IP: ${destIP}`);
  await sleep(200);
  addTermLine('attack-term', 'term-out', `[*] Target Domain: ${domain}`);
  await sleep(200);
  addTermLine('attack-term', 'term-out', `[*] Rogue Redirect IP: ${rougeIP}  ← our evil server`);
  await sleep(200);
  addTermLine('attack-term', 'term-out', `[*] Transaction ID range: ${firstId} to ${lastId}`);
  await sleep(400);
  addTermLine('attack-term', 'term-warn', `[!] How each packet is crafted:`);
  await sleep(200);
  addTermLine('attack-term', 'term-out', `    Net::DNS  → encode DNS response: ${domain} A ${rougeIP}`);
  await sleep(200);
  addTermLine('attack-term', 'term-out', `    Net::RawIP → forge UDP: src=${srcIP}:5353 → dst=${destIP}:53`);
  await sleep(400);
  addTermLine('attack-term', 'term-warn', `[!] Flooding started — race condition with real DNS server!`);
  await sleep(300);

  // Highlight attack flow step
  highlightDnsStep(2);

  const totalTxids = (lastId - firstId) * repeats;
  let txidBatch = [];

  for (let rep = 0; rep < repeats; rep++) {
    for (let id = firstId; id < lastId; id++) {
      state.txidAttempts++;
      state.packetsSpoof++;

      // Spoof packet animation toward victim
      animatePacket('lane2', 'spoof', true);

      // push to txid reel
      const chip = document.createElement('div');
      chip.className = 'txid-chip';
      chip.textContent = 'TxID:' + id;
      $('txid-reel').appendChild(chip);
      $('txid-reel').scrollTop = $('txid-reel').scrollHeight;
      txidBatch.push({ chip, id });

      const pct = Math.min(100, (state.txidAttempts / Math.max(totalTxids, 1)) * 100);
      updateMeter('attack-meter', pct);
      pushGraphBar(Math.random() * 50 + 15);

      // victim stress
      if (state.packetsSpoof > 2) { setNodeActive('ns-victim', true); }

      if (state.txidAttempts % 3 === 0) {
        addTermLine('attack-term', 'term-spoof',
          `  [TX] Forged: src=${srcIP}:5353 → dst=${destIP}:53 | TxID:${id} | A:${rougeIP} [UDP raw]`);
      }

      // Show narration at milestones
      if (state.packetsSpoof === 3) {
        setNarration(`🔴 Sending forged DNS responses... Each packet claims: "${domain} = ${rougeIP}". Waiting for one to match the victim's TxID...`, 'attack');
      }

      updateStats();
      await sleep(Math.max(interval * 1000, 80));
    }

    if (rep === Math.floor(repeats / 2)) {
      setNarration(`⚡ ${state.packetsSpoof} spoofed packets sent! The real DNS server is also responding with the legitimate IP. It's a RACE — which response arrives first?`, 'attack');
      showTeachingPopup('The Race Condition',
        `Right now, two responses are in flight to the victim:<br><br>
         🔴 <b>Our forged response</b>: src=${srcIP}, TxID:${firstId}–${lastId-1}, A-record → ${rougeIP}<br>
         🟢 <b>Real DNS server</b>: A-record → 128.46.188.56<br><br>
         The victim accepts whichever arrives FIRST and matches the TxID!<br><br>
         By flooding many TxIDs simultaneously, we increase our odds of winning the race → Birthday Attack!`, '#ef4444', 6000);
    }
  }

  // Simulate cache poisoning success
  await sleep(600);
  const hitId = firstId + Math.floor((lastId - firstId) / 2);
  txidBatch.forEach(({ chip, id }) => {
    if (id === hitId) chip.classList.add('matched');
  });
  state.txidHit = true;
  state.victimCached = 'poisoned';
  updateMeter('attack-meter', 100);
  pushGraphBar(68);

  setNodeActive('ns-victim', false);
  document.querySelector('.node-card.victim').classList.add('stressed');
  setNodeStatus('ns-victim', 'danger');
  highlightDnsStep(3);
  poisonDnsStep(3);

  await sleep(400);
  addTermLine('attack-term', 'term-err', ``);
  addTermLine('attack-term', 'term-err', `[!] ══════════ CACHE POISONING CONFIRMED ══════════`);
  addTermLine('attack-term', 'term-err', `[!] TxID ${hitId} MATCHED the victim's pending query!`);
  addTermLine('attack-term', 'term-err', `[!] ${domain} is now cached as ${rougeIP}`);
  addTermLine('attack-term', 'term-err', `[!] TTL: 86400 seconds (24 hours!) — victim will use rogue IP all day`);
  await sleep(300);
  addTermLine('attack-term', 'term-spoof', `[!] Victim will now connect to ROGUE SERVER for ${domain}`);
  await sleep(300);
  addTermLine('attack-term', 'term-ok',  `[+] Total spoofed packets sent: ${state.packetsSpoof}`);
  addTermLine('attack-term', 'term-ok',  `[+] Total TxIDs attempted: ${state.txidAttempts}`);
  addTermLine('attack-term', 'term-ok',  `[+] Attack duration: ${(totalTxids * 0.1).toFixed(1)}s — cache poisoned!`);

  // animate victim connecting to rogue
  animatePacket('lane3', 'rogue-conn', true);
  highlightDnsStep(4);
  poisonDnsStep(4);

  $('cache-status').textContent = `🔴 POISONED → ${rougeIP}`;
  $('cache-status').style.color = 'var(--accent-red)';
  state.phase = 'CACHE POISONED ☠';
  updateStats();
  setNodeActive('ns-attacker', false);
  state.attackRunning = false;

  setNarration(`☠️ Cache POISONED! ${domain} now resolves to ${rougeIP} on the victim. All connections to this domain will go to our rogue server — Man-in-the-Middle achieved!`, 'attack');
  showTeachingPopup('Cache Poisoning Successful! ☠',
    `The victim's DNS cache now contains:<br>
     <code style="color:#ef4444">${domain} → ${rougeIP}</code><br><br>
     This means any user on the victim machine who visits this website will connect to <b>our rogue server</b> instead!<br><br>
     <b>Impact:</b> Credential theft, phishing, HTTPS downgrade attacks...<br><br>
     <b>Defense:</b><br>
     • DNSSEC — cryptographic signatures on DNS records<br>
     • Source port randomization (Kaminsky fix)<br>
     • DNS-over-HTTPS (DoH)<br><br>
     ✅ Go to Packet Capture to see the attack traffic!`, '#ef4444', 9000);
}

function stopAttack() {
  state.attackRunning = false;
  clearInterval(attackTimer);
  state.phase = 'STOPPED';
  updateStats();
}

$('btn-start-attack').addEventListener('click', runAttack);
$('btn-stop-attack').addEventListener('click', stopAttack);
$('btn-reset-attack').addEventListener('click', () => {
  state.attackRunning = false;
  state.packetsSpoof = 0;
  state.txidAttempts = 0;
  state.victimCached = 'legit';
  state.phase = 'idle';
  updateMeter('attack-meter', 0);
  clearTerm('attack-term');
  buildGraph();
  $('txid-reel').innerHTML = '';
  $('cache-status').textContent = '🟢 LEGITIMATE (128.46.188.56)';
  $('cache-status').style.color = 'var(--accent-green)';
  document.querySelectorAll('.node-card').forEach(c => { c.classList.remove('stressed','active-node'); });
  setNodeStatus('ns-victim', 'up');
  document.querySelectorAll('.dns-step').forEach(s => s.className = 'dns-step');
  updateStats();
  setNarration('Attack reset. Reconfigure parameters and click Launch Attack.', 'info');
});

// Config display updates
['cfg-first-id','cfg-last-id','cfg-interval','cfg-repeats'].forEach(id => {
  const el = $(id);
  if (!el) return;
  const display = $(id + '-val');
  el.addEventListener('input', () => { if (display) display.textContent = el.value; });
});

/* ─── PACKET CAPTURE TAB ─── */
let pktCount = 0;
const pktSeeds = [
  { t: '0.000000', src: '10.0.0.8:1026',    dst: '10.0.0.1:53',       proto: 'DNS', len: 48,  type: 'query', info: 'Standard query 0x1f2a A moonshine.ecn.purdue.edu (victim → legit DNS)' },
  { t: '0.012341', src: '192.168.1.105:5353',dst: '192.168.1.100:53',  proto: 'DNS', len: 74,  type: 'spoof', info: 'SPOOFED response TxID:20 A→192.168.1.101 [forged src — our attacker!]' },
  { t: '0.012400', src: '192.168.1.105:5353',dst: '192.168.1.100:53',  proto: 'DNS', len: 74,  type: 'spoof', info: 'SPOOFED response TxID:21 A→192.168.1.101 [flood continues...]' },
  { t: '0.015000', src: '10.0.0.1:53',       dst: '10.0.0.8',          proto: 'DNS', len: 82,  type: 'legit', info: 'Legit DNS response TxID:21 A→128.46.188.56 (TOO LATE — spoofed already won!)' },
  { t: '0.015100', src: '192.168.1.105:5353',dst: '192.168.1.100:53',  proto: 'DNS', len: 74,  type: 'spoof', info: 'SPOOFED response TxID:21 A→192.168.1.101 ← RACE WIN — TxID matched!' },
  { t: '0.020000', src: '10.0.0.8',          dst: '192.168.1.101',     proto: 'TCP', len: 60,  type: 'rogue', info: 'SYN → victim connecting to ROGUE server 192.168.1.101! (cache poisoned)' },
  { t: '0.021500', src: '192.168.1.101',     dst: '10.0.0.8',          proto: 'TCP', len: 60,  type: 'rogue', info: 'SYN-ACK from rogue server — TCP handshake in progress' },
  { t: '0.022000', src: '10.0.0.8',          dst: '192.168.1.101',     proto: 'TCP', len: 52,  type: 'rogue', info: 'ACK — MITM connection established to rogue server!!' },
];

function addPktRow(pkt, baseTime) {
  const tbody = $('pkt-tbody');
  const tr = document.createElement('tr');
  let cls = 'pkt-out';
  let flag = '';
  if (pkt.type === 'spoof') { cls = 'pkt-spoof'; flag = '<span class="flag-spoof">SPOOF</span>'; }
  else if (pkt.type === 'legit') { cls = 'pkt-legit'; flag = '<span class="flag-legit">LEGIT</span>'; }
  else if (pkt.type === 'query') { cls = 'pkt-query'; flag = '<span class="flag-query">QUERY</span>'; }
  else if (pkt.type === 'rogue') { cls = 'pkt-spoof'; flag = '<span class="flag-spoof">ROGUE</span>'; }
  tr.innerHTML = `
    <td class="${cls}">${(parseFloat(pkt.t) + baseTime).toFixed(6)}</td>
    <td>${flag}</td>
    <td class="${cls}">${pkt.src}</td>
    <td>${pkt.dst}</td>
    <td>${pkt.proto}</td>
    <td>${pkt.len}</td>
    <td style="color:var(--text-muted);font-size:0.72rem">${pkt.info}</td>`;
  tbody.appendChild(tr);
  tbody.parentElement.scrollTop = tbody.parentElement.scrollHeight;
}

async function startCapture() {
  if ($('btn-cap').disabled) return;
  $('btn-cap').disabled = true;
  clearTerm('cap-term');
  const tbody = $('pkt-tbody');
  tbody.innerHTML = '';
  const baseTime = parseFloat((Math.random() * 5).toFixed(3));

  showTeachingPopup('Reading the DNS Spoofing Capture',
    `Watch for the <b>SPOOF</b> packets:<br><br>
     • Source: <code>192.168.1.105:5353</code> — this is the <b>forged source IP</b> impersonating the real DNS server<br>
     • Destination: victim's DNS resolver port 53<br>
     • Content: A-record answer mapping the domain to <b>rogue IP 192.168.1.101</b><br><br>
     Notice the TxID values match what we configured — the attack targets specific IDs to win the race!<br><br>
     🔴 ROGUE rows = victim connecting to attacker's server (MITM achieved!)`, '#06b6d4', 9000);
  setNarration('📡 tcpdump capturing DNS traffic. Watch for SPOOF packets with forged source IPs and ROGUE rows showing victim connecting to our server!', 'dns');

  addTermLine('cap-term', 'term-prompt', 'root@victim_node:~# ');
  await sleep(200);
  const d = document.createElement('div');
  d.className = 'term-line';
  d.innerHTML = `<span class="term-cmd">tcpdump -i eth0 -n udp port 53 -vv 2>&1 | head -60</span>`;
  $('cap-term').appendChild(d);
  await sleep(500);
  addTermLine('cap-term', 'term-out', 'tcpdump: listening on eth0, link-type EN10MB (Ethernet), capture size 262144 bytes');
  addTermLine('cap-term', 'term-out', '─── Waiting for DNS packets... ───');

  for (const pkt of pktSeeds) {
    await sleep(400);
    addPktRow(pkt, baseTime);
    const ts = (parseFloat(pkt.t) + baseTime).toFixed(6);
    addTermLine('cap-term', pkt.type === 'spoof' || pkt.type === 'rogue' ? 'term-spoof' : pkt.type === 'legit' ? 'term-ok' : 'term-out',
      `${ts}  ${pkt.src} > ${pkt.dst}: ${pkt.info}`);

    // Narrate key moments
    if (pkt.type === 'spoof' && pkt.t === '0.012341') {
      setNarration(`🔴 First spoofed DNS response appeared! Source shows ${pkt.src} (forged!) — this is our attacker pretending to be the real DNS server!`, 'attack');
    } else if (pkt.type === 'legit') {
      setNarration(`🟢 The real DNS server finally responds with the legitimate IP 128.46.188.56 — but the spoofed response already arrived first! The cache is poisoned.`, 'warn');
    } else if (pkt.type === 'rogue' && pkt.t === '0.020000') {
      setNarration(`☠️ Victim is now connecting to the ROGUE server 192.168.1.101! This is the Man-in-the-Middle — attacker controls the connection!`, 'attack');
    }
  }

  await sleep(400);
  addTermLine('cap-term', 'term-warn', `${pktSeeds.length} packets captured | DNS cache poisoning attack CONFIRMED`);
  addTermLine('cap-term', 'term-err', `MITM achieved: victim → rogue server for moonshine.ecn.purdue.edu`);
  $('btn-cap').disabled = false;
}
$('btn-cap').addEventListener('click', startCapture);

/* ─── INIT ─── */
updateStats();
switchTab('setup');
setNarration('Welcome to Experiment 17 — DNS Spoofing Attack! Click each ▶ Run button in the Setup tab. Popups will explain each step as it happens.', 'info');
