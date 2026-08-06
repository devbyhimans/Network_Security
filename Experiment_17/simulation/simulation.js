// simulation.js — DNS Spoofing Attack (Experiment 17)
// Author: Avinash Kak course simulation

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
  $('stat-cache').textContent = state.victimCached === 'legit' ? 'LEGIT' : 'POISONED';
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
  const step = directionRight ? 4 : -4;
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

/* ─── Tabs ─── */
function switchTab(tab) {
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.id === 'tab-' + tab));
}
document.querySelectorAll('.tab-btn').forEach(b => b.addEventListener('click', () => switchTab(b.dataset.tab)));

/* ─── SETUP TAB ─── */
const setupSteps = [
  {
    desc: "Create isolated Docker bridge network (10.0.0.0/24)",
    code: "docker network create --subnet=10.0.0.0/24 lab_net",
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
      ["term-ok",   "[✔] victim_node running — bind9 listening on 53/UDP"],
    ],
    nodeUp: "ns-victim"
  },
  {
    desc: "Launch attacker node (NET_RAW + NET_ADMIN capabilities)",
    code: "docker run -d --name attacker_node --network lab_net --ip 10.0.0.3 `\n  --cap-add=NET_RAW --cap-add=NET_ADMIN ubuntu:latest bash",
    lines: [
      ["term-info", "PS C:\\> docker run -d --name attacker_node --network lab_net --ip 10.0.0.3 `"],
      ["term-info", "         --cap-add=NET_RAW --cap-add=NET_ADMIN ubuntu:latest bash"],
      ["term-out",  "──────────────────────────────────────────────────────"],
      ["term-out",  "[*] Starting attacker_node with elevated capabilities..."],
      ["term-out",  "    • Name       : attacker_node"],
      ["term-out",  "    • IP Address : 10.0.0.3  (static)"],
      ["term-warn", "    • Cap: NET_RAW   → raw socket access (needed for Net::RawIP spoofing)"],
      ["term-warn", "    • Cap: NET_ADMIN → network interface manipulation"],
      ["term-ok",   "[✔] attacker_node running with raw socket capability."],
    ],
    nodeUp: "ns-attacker"
  },
  {
    desc: "Install Perl modules (Net::DNS, Net::RawIP) on attacker",
    code: "docker exec attacker_node bash -c `\n  \"apt-get install -y libnet-dns-perl libnet-rawip-perl\"",
    lines: [
      ["term-info", "PS C:\\> docker exec attacker_node bash -c \"apt-get install -y libnet-dns-perl libnet-rawip-perl\""],
      ["term-out",  "──────────────────────────────────────────────────────"],
      ["term-out",  "root@attacker_node:/# apt-get install -y libnet-dns-perl libnet-rawip-perl"],
      ["term-out",  "Reading package lists... Done"],
      ["term-out",  "Building dependency tree... Done"],
      ["term-out",  ""],
      ["term-out",  "Installing packages:"],
      ["term-out",  "  libnet-dns-perl   (1.36-1)  [██████████] OK  ← DNS packet encoding"],
      ["term-out",  "  libnet-rawip-perl (0.25-5)  [██████████] OK  ← Raw IP/UDP crafting"],
      ["term-ok",   "[✔] Net::DNS installed — can build DNS query/response packets."],
      ["term-ok",   "[✔] Net::RawIP installed — can spoof source IP addresses."],
    ],
    nodeUp: null
  },
  {
    desc: "Copy spoofing scripts into attacker container",
    code: "docker cp dns_fake_response.pl attacker_node:/root/\ndocker cp dns_spoofing_attack.pl attacker_node:/root/",
    lines: [
      ["term-info", "PS C:\\> docker cp dns_fake_response.pl attacker_node:/root/"],
      ["term-ok",   "[✔] dns_fake_response.pl → attacker_node:/root/  (4.3 KB)"],
      ["term-out",  "    Purpose: Floods victim with TxID 34000-34001 forged DNS responses"],
      ["term-info", "PS C:\\> docker cp dns_spoofing_attack.pl attacker_node:/root/"],
      ["term-ok",   "[✔] dns_spoofing_attack.pl → attacker_node:/root/  (2.9 KB)"],
      ["term-out",  "    Purpose: Core DNS spoofing — forges A-records pointing to rogue IP"],
      ["term-ok",   "[✔] All scripts ready. Lab setup complete!"],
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

  for (const [cls, txt] of step.lines) {
    await sleep(550);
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

  const steps = [
    ['term-prompt', `root@attacker_node:~# `, 'term-cmd', `nmap -sU -p 53 ${victimIP}`],
    ['term-out', 'Starting Nmap 7.94 scan...'],
    ['term-out', `Scanning ${victimIP} [1 port]`],
    ['term-ok',  `53/udp open | filtered domain`],
    ['term-out', ''],
    ['term-prompt', `root@attacker_node:~# `, 'term-cmd', `dig @${victimIP} ${domain}`],
    ['term-out', `; &lt;&lt;&gt;&gt; DiG 9.18.1 &lt;&lt;&gt;&gt; @${victimIP} ${domain}`],
    ['term-out', `;; QUESTION SECTION:`],
    ['term-out', `;${domain}.  IN A`],
    ['term-out', ''],
    ['term-out', `;; ANSWER SECTION:`],
    ['term-ok',  `${domain}. 86400 IN A  128.46.188.56`],
    ['term-out', ''],
    ['term-out', `;; Query time: 14 msec | SERVER: ${victimIP}#53`],
    ['term-warn', `⚠  Victim resolver uses UDP port 53 — spoofing target identified`],
    ['term-info', `→ Victim DNS port: 53/UDP  |  Domain target: ${domain}`],
    ['term-info', `→ Legitimate IP: 128.46.188.56  |  Rogue IP: 192.168.1.101`],
  ];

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
    // animate packet during dig
    if (args[0] === 'term-out' && args[1] && args[1].includes('DiG')) {
      animatePacket('lane1', 'dns-query', true);
    }
  }

  $('recon-result').style.display = 'block';
  $('recon-running').style.display = 'none';
  state.phase = 'RECON DONE';
  updateStats();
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

  addTermLine('attack-term', 'term-prompt', `root@attacker_node:~# perl dns_spoofing_attack.pl`);
  await sleep(400);
  addTermLine('attack-term', 'term-out', `[*] Source IP (spoofed as legit DNS): ${srcIP}`);
  await sleep(300);
  addTermLine('attack-term', 'term-out', `[*] Victim IP: ${destIP}`);
  await sleep(300);
  addTermLine('attack-term', 'term-out', `[*] Domain: ${domain}`);
  await sleep(300);
  addTermLine('attack-term', 'term-out', `[*] Rogue IP: ${rougeIP}`);
  await sleep(300);
  addTermLine('attack-term', 'term-out', `[*] Transaction ID range: ${firstId}–${lastId}`);
  await sleep(400);
  addTermLine('attack-term', 'term-warn', `[!] Flooding victim's DNS resolver with spoofed responses...`);
  await sleep(500);

  const totalTxids = (lastId - firstId) * repeats;
  let txidBatch = [];

  for (let rep = 0; rep < repeats; rep++) {
    for (let id = firstId; id < lastId; id++) {
      state.txidAttempts++;
      state.packetsSpoof++;

      // spoof packet animation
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
          `  [TX] Spoofed DNS Response | TxID: ${id} | ${domain} → ${rougeIP} [UDP:5353→53]`);
      }

      updateStats();
      await sleep(Math.max(interval * 1000, 80));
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

  await sleep(400);
  addTermLine('attack-term', 'term-err',
    `[!] CACHE POISONING CONFIRMED — TxID ${hitId} MATCHED!`);
  await sleep(300);
  addTermLine('attack-term', 'term-err',
    `[!] ${domain} cached as ${rougeIP} in victim resolver!`);
  await sleep(300);
  addTermLine('attack-term', 'term-spoof',
    `[!] Victim will now connect to ROGUE SERVER for ${domain}`);
  await sleep(300);
  addTermLine('attack-term', 'term-ok',
    `[+] Total spoofed packets sent: ${state.packetsSpoof}`);
  addTermLine('attack-term', 'term-ok',
    `[+] Total TxIDs attempted: ${state.txidAttempts}`);

  // animate rogue connection
  animatePacket('lane3', 'rogue-conn', true);
  poisonDnsStep(3);

  $('cache-status').textContent = `🔴 POISONED → ${rougeIP}`;
  $('cache-status').style.color = 'var(--accent-red)';
  state.phase = 'CACHE POISONED';
  updateStats();
  setNodeActive('ns-attacker', false);
  state.attackRunning = false;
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
  { t: '0.000000', src: '10.0.0.8', dst: '10.0.0.1:53',  proto: 'DNS', len: 48,  type: 'query', info: 'Standard query 0x1f2a A moonshine.ecn.purdue.edu' },
  { t: '0.012341', src: '10.0.0.1:53', dst: '10.0.0.8',   proto: 'DNS', len: 82,  type: 'legit', info: 'Standard query response 0x1f2a A 128.46.188.56' },
  { t: '0.018000', src: '192.168.1.105', dst: '10.0.0.8', proto: 'DNS', len: 74,  type: 'spoof', info: 'SPOOFED response TxID:20 A 192.168.1.101 [forged src:5353]' },
  { t: '0.018001', src: '192.168.1.105', dst: '10.0.0.8', proto: 'DNS', len: 74,  type: 'spoof', info: 'SPOOFED response TxID:21 A 192.168.1.101 [forged src:5353]' },
  { t: '0.022100', src: '10.0.0.8', dst: '192.168.1.105', proto: 'DNS', len: 42,  type: 'query', info: 'Resolver query for moonshine.ecn.purdue.edu' },
  { t: '0.025000', src: '192.168.1.105', dst: '10.0.0.8', proto: 'DNS', len: 74,  type: 'spoof', info: 'SPOOFED response TxID:21 A 192.168.1.101 RACE WIN!' },
  { t: '0.030000', src: '10.0.0.8', dst: '192.168.1.101', proto: 'TCP', len: 60,  type: 'rogue',  info: 'SYN — victim connecting to ROGUE server!' },
  { t: '0.031500', src: '192.168.1.101', dst: '10.0.0.8', proto: 'TCP', len: 60,  type: 'rogue',  info: 'SYN-ACK from rogue server' },
  { t: '0.032000', src: '10.0.0.8', dst: '192.168.1.101', proto: 'TCP', len: 52,  type: 'rogue',  info: 'ACK — TCP session established to rogue!' },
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
    <td style="color:var(--text-muted)">${pkt.info}</td>`;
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

  addTermLine('cap-term', 'term-prompt', 'root@attacker_node:~# ');
  await sleep(200);
  const d = document.createElement('div');
  d.className = 'term-line';
  d.innerHTML = `<span class="term-cmd">tcpdump -i eth0 -n udp port 53 -vv 2>&1 | head -60</span>`;
  $('cap-term').appendChild(d);
  await sleep(500);
  addTermLine('cap-term', 'term-out', 'tcpdump: listening on eth0, link-type EN10MB (Ethernet), capture size 262144 bytes');

  for (const pkt of pktSeeds) {
    await sleep(320);
    addPktRow(pkt, baseTime);
    const ts = (parseFloat(pkt.t) + baseTime).toFixed(6);
    addTermLine('cap-term', pkt.type === 'spoof' || pkt.type === 'rogue' ? 'term-spoof' : pkt.type === 'legit' ? 'term-ok' : 'term-out',
      `${ts}  ${pkt.src} > ${pkt.dst}: ${pkt.info}`);
  }

  await sleep(400);
  addTermLine('cap-term', 'term-warn', `${pktSeeds.length} packets captured | DNS cache poisoned!`);
  $('btn-cap').disabled = false;
}
$('btn-cap').addEventListener('click', startCapture);

/* ─── INIT ─── */
updateStats();
switchTab('setup');
