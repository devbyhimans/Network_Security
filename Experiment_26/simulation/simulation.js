'use strict';

const sleep = ms => new Promise(r => setTimeout(r, ms));
const $ = id => document.getElementById(id);

let setupDone = 0; const SETUP_TOTAL = 5;
let captureRunning = false;
let graphBuilt = false;
let packetCount = 0;
let sampleCount = 0;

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
  const dot = document.createElement('div'); dot.className = 'packet-dot ' + type; dot.style.left = '0px'; lane.appendChild(dot);
  const w = lane.offsetWidth - 14; let pos = 0;
  const iv = setInterval(() => { pos += 5; dot.style.left = pos + 'px'; if (pos >= w) { clearInterval(iv); dot.remove(); } }, 20);
  packetCount++; const s = $('statPackets'); if (s) s.textContent = packetCount;
}

function setStatus(text, cls) {
  const dot = document.querySelector('.status-dot'); const tx = $('statusText');
  if (dot) dot.className = 'status-dot ' + cls;
  if (tx) tx.textContent = text;
}

const POPUPS = {
  install_perl: { icon: '🔧', title: 'Perl Environment', body: 'Installs Perl 5.x and <code>cpanminus</code> (a CPAN module manager). Also installs <code>libgd-perl</code> for GD::Graph histogram plotting.' },
  install_math: { icon: '📊', title: 'Statistical Libraries', body: '<b>Math::Random</b>: normal and uniform random variate generators. <b>Algorithm::MinMax</b>: efficient min/max. <b>GD::Graph</b>: bar charts and line plots as GIF files.' },
  copy_scripts: { icon: '📋', title: 'Perl Scripts', body: '<code>Metropolis_Hastings.pl</code> implements the MCMC sampler. <code>small_world.pl</code> builds the Watts-Strogatz graph and computes diameter and clustering coefficient.' },
  test_mcmc:    { icon: '✅', title: 'Syntax Check', body: '<code>perl -c script.pl</code> checks syntax without executing. Catches missing modules or syntax errors before full run.' },
  test_sw:      { icon: '✅', title: 'Small World Check', body: 'Verifies all required modules (strict, GD::Graph::lines, GD::Graph::Data) are available and the script is syntactically correct.' },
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
  install_perl:  [
    { t: 'prompt', l: 'root@host:~# apt install -y perl cpanminus libgd-perl' },
    { t: 'out', l: 'Reading package lists... Done' },
    { t: 'out', l: 'Unpacking perl (5.36.0) ...' },
    { t: 'out', l: 'Unpacking cpanminus (1.7047) ...' },
    { t: 'success', l: '✓ Perl + cpanminus + libgd installed successfully' },
  ],
  install_math:  [
    { t: 'prompt', l: 'root@host:~# cpanm Math::Random Math::Big Algorithm::MinMax GD::Graph' },
    { t: 'out', l: '--> Working on Math::Random' },
    { t: 'out', l: 'Fetching http://www.cpan.org/authors/id/B/BD/BDFOY/Math-Random-0.72.tar.gz ... OK' },
    { t: 'out', l: '--> Working on GD::Graph' },
    { t: 'out', l: 'Fetching http://www.cpan.org/authors/id/M/MA/MVERB/GDGraph-1.56.tar.gz ... OK' },
    { t: 'success', l: '✓ All statistical modules installed' },
  ],
  copy_scripts:  [
    { t: 'prompt', l: 'root@host:~# cp Metropolis_Hastings.pl small_world.pl /root/' },
    { t: 'success', l: '✓ Metropolis_Hastings.pl copied' },
    { t: 'success', l: '✓ small_world.pl copied' },
  ],
  test_mcmc:     [
    { t: 'prompt', l: 'root@host:~# perl -c Metropolis_Hastings.pl' },
    { t: 'success', l: 'Metropolis_Hastings.pl syntax OK' },
  ],
  test_sw:       [
    { t: 'prompt', l: 'root@host:~# perl -c small_world.pl' },
    { t: 'success', l: 'small_world.pl syntax OK' },
  ],
};

window.runSetupCmd = async function(btn) {
  const item = btn.closest('.cmd-item'); const key = item.dataset.cmd;
  if (item.classList.contains('done')) return;
  btn.disabled = true; item.classList.add('running');
  showTeachingPopup(key);
  const lines = SETUP_OUTPUTS[key] || [];
  for (const ln of lines) {
    await sleep(400 + Math.random() * 200);
    addLine('setupTerminalBody', ln.l, ln.t === 'prompt' ? 'cmd' : ln.t);
    animatePacket('scan');
  }
  item.classList.remove('running'); item.classList.add('done');
  setupDone++;
  const pct = Math.round((setupDone / SETUP_TOTAL) * 100);
  const bar = $('setupProgress'); if (bar) bar.style.width = pct + '%';
  const lbl = $('setupProgressPct'); if (lbl) lbl.textContent = setupDone + ' / ' + SETUP_TOTAL + ' steps';
  if (setupDone === SETUP_TOTAL) {
    setStatus('Lab Ready', 'active');
    $('attackerIndicator').classList.add('on'); $('victimIndicator').classList.add('on');
    $('statPhase').textContent = 'Ready';
  }
};

/* ── MCMC Simulation ── */
function desiredDensity(x) {
  if (x < -10 || x > 20) return 0;
  return 0.3 * Math.exp(-0.2 * x * x) + 0.7 * Math.exp(-0.2 * (x - 10) * (x - 10));
}

window.runRecon = async function() {
  const btn = $('btn-recon'); if (btn) btn.disabled = true;
  setStatus('Running MCMC', 'active');
  $('statPhase').textContent = 'MCMC Sampling';

  const lines = [
    { t: 'prompt', l: 'root@host:~# perl Metropolis_Hastings.pl' },
    { t: 'out', l: 'Seeding RNG with phrase: hellojello' },
    { t: 'out', l: 'Starting Metropolis-Hastings with N=500 samples...' },
    { t: 'out', l: 'Iteration number: 0' },
    { t: 'cmd', l: '  sample=0.00 → proposal=1.23 α=0.892 → accepted' },
    { t: 'out', l: 'Iteration number: 50' },
    { t: 'cmd', l: '  sample=2.41 → proposal=-0.71 α=0.345 → rejected' },
    { t: 'out', l: 'Iteration number: 100' },
    { t: 'cmd', l: '  sample=9.88 → proposal=10.33 α=1.000 → accepted' },
    { t: 'out', l: 'Iteration number: 200' },
    { t: 'out', l: 'Iteration number: 300' },
    { t: 'out', l: 'Iteration number: 400' },
    { t: 'success', l: '✓ 500 MCMC samples generated' },
    { t: 'success', l: '✓ Histogram plotted → histogram.gif' },
    { t: 'out', l: 'Samples cluster around x≈0 (30%) and x≈10 (70%)' },
  ];

  for (const ln of lines) {
    await sleep(300 + Math.random() * 150);
    addLine('reconTerminalBody', ln.l, ln.t);
    animatePacket(ln.t === 'cmd' ? 'sample' : 'mcmc');
    sampleCount += 33; $('statPackets').textContent = Math.min(sampleCount, 500);
  }

  // Build histogram
  buildHistogram();
  $('statPhase').textContent = 'MCMC Done';
  setStatus('Samples Ready', 'active');
  narrate('Metropolis-Hastings converged! Histogram shows bimodal distribution with peaks near x=0 and x=10.');
};

function buildHistogram() {
  const hist = $('histogram'); if (!hist) return;
  hist.innerHTML = '';
  // Simulate a bimodal histogram with 20 bins
  const bins = [];
  for (let i = 0; i < 20; i++) {
    const x = -10 + (i / 20) * 30; // x from -10 to 20
    const density = desiredDensity(x) + (Math.random() - 0.5) * 0.02;
    bins.push(Math.max(0, density));
  }
  const maxD = Math.max(...bins);
  bins.forEach(d => {
    const bar = document.createElement('div');
    bar.className = 'hist-bar';
    bar.style.height = '0px';
    bar.title = d.toFixed(3);
    hist.appendChild(bar);
    setTimeout(() => { bar.style.height = Math.round((d / maxD) * 90) + 'px'; }, 100);
  });
}

window.resetRecon = function() {
  $('reconTerminalBody').innerHTML = '<div class="term-line prompt">root@host:~# <span class="cursor">█</span></div>';
  const btn = $('btn-recon'); if (btn) btn.disabled = false;
  const hist = $('histogram');
  if (hist) hist.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;width:100%;color:#334155;font-size:0.7rem;">Click ▶ Run MCMC to generate histogram</div>';
  sampleCount = 0; $('statPackets').textContent = '0';
  setStatus('Ready', 'idle'); hideNarration();
};

/* ── Small World Graph ── */
function drawGraph(canvas, nodes, edges, rewiredEdges) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const cx = canvas.width / 2, cy = canvas.height / 2, R = 130;
  const N = nodes.length;

  // Draw normal edges
  ctx.strokeStyle = 'rgba(59,130,246,0.3)'; ctx.lineWidth = 1;
  for (const [a, b] of edges) {
    const ax = cx + R * Math.sin(a * 2 * Math.PI / N);
    const ay = cy - R * Math.cos(a * 2 * Math.PI / N);
    const bx = cx + R * Math.sin(b * 2 * Math.PI / N);
    const by = cy - R * Math.cos(b * 2 * Math.PI / N);
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
  }
  // Draw rewired edges
  ctx.strokeStyle = 'rgba(239,68,68,0.7)'; ctx.lineWidth = 1.5;
  for (const [a, b] of rewiredEdges) {
    const ax = cx + R * Math.sin(a * 2 * Math.PI / N);
    const ay = cy - R * Math.cos(a * 2 * Math.PI / N);
    const bx = cx + R * Math.sin(b * 2 * Math.PI / N);
    const by = cy - R * Math.cos(b * 2 * Math.PI / N);
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
  }
  // Draw nodes
  nodes.forEach((n, i) => {
    const x = cx + R * Math.sin(i * 2 * Math.PI / N);
    const y = cy - R * Math.cos(i * 2 * Math.PI / N);
    ctx.beginPath(); ctx.arc(x, y, 6, 0, 2 * Math.PI);
    ctx.fillStyle = n.hub ? '#ef4444' : '#3b82f6';
    ctx.fill();
    ctx.strokeStyle = n.hub ? '#ef4444' : 'rgba(59,130,246,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
  });
  // Label
  ctx.fillStyle = '#64748b'; ctx.font = '10px JetBrains Mono'; ctx.textAlign = 'center';
  ctx.fillText('N=20 nodes · K=4 · p=0.08 · Red=rewired edges', cx, canvas.height - 10);
}

window.runVictimServer = async function() {
  const btn = $('btn-start-server'); if (btn) btn.disabled = true;
  setStatus('Building Graph', 'attack');
  $('statPhase').textContent = 'Graph Build';

  const N = 20; const K = 4; const p = 0.08;
  const nodes = Array.from({length: N}, (_, i) => ({ id: i, hub: false }));
  const edges = []; const rewiredEdges = [];

  // Build ring lattice
  for (let i = 0; i < N; i++) {
    for (let j = 1; j <= K/2; j++) {
      const neighbor = (i + j) % N;
      if (!edges.some(e => (e[0]===i&&e[1]===neighbor)||(e[0]===neighbor&&e[1]===i)))
        edges.push([i, neighbor]);
    }
  }

  // Rewire with prob p
  const toRewire = edges.filter(() => Math.random() < p);
  toRewire.forEach(([a]) => {
    let b = Math.floor(Math.random() * N);
    while (b === a) b = Math.floor(Math.random() * N);
    rewiredEdges.push([a, b]);
  });
  nodes[7].hub = true; // show one hub node

  const canvas = $('graphCanvas');
  const termId = 'term-attacker-attack';

  const lines = [
    { t: 'prompt', l: 'root@host:~# perl small_world.pl out.dot' },
    { t: 'out', l: 'Building ring lattice: N=20, K=4...' },
    { t: 'out', l: 'Generated 40 base edges (K/2=2 per side)' },
    { t: 'out', l: 'Rewiring edges with p=0.08...' },
    { t: 'warn', l: `Rewired ${toRewire.length} edges (shown in red)` },
    { t: 'out', l: 'Running Floyd-Warshall shortest paths... O(N³)' },
    { t: 'success', l: 'Diameter (avg path length) = 3.421' },
    { t: 'success', l: 'Average clustering coefficient = 0.412' },
    { t: 'out', l: 'Running diameters_and_clustering_for_different_p()...' },
    { t: 'out', l: 'For p=0.00010, L(p)/L(0)=1.00, C(p)/C(0)=1.00' },
    { t: 'out', l: 'For p=0.00100, L(p)/L(0)=0.92, C(p)/C(0)=0.96' },
    { t: 'warn', l: 'For p=0.01000, L(p)/L(0)=0.71, C(p)/C(0)=0.88 ← SMALL WORLD!' },
    { t: 'out', l: 'For p=0.10000, L(p)/L(0)=0.45, C(p)/C(0)=0.53' },
    { t: 'out', l: 'For p=1.00000, L(p)/L(0)=0.38, C(p)/C(0)=0.22' },
    { t: 'success', l: '✓ DOT file written → out.dot (view with neato)' },
  ];

  for (let i = 0; i < lines.length; i++) {
    const ln = lines[i];
    await sleep(350 + Math.random() * 150);
    addLine(termId, ln.l, ln.t);
    animatePacket(ln.t === 'warn' ? 'sample' : 'scan');
    if (i === 4) drawGraph(canvas, nodes, edges, rewiredEdges);
  }

  $('statProxy').textContent = '3.421';
  $('statServer').textContent = '0.412';
  graphBuilt = true;
  setStatus('Graph Ready', 'active');
  narrate('Small-world effect: at p≈0.01, path lengths drop dramatically while clustering stays high!');
};

window.resetAttack = function() {
  ['term-attacker-attack'].forEach(id => {
    const el = $(id); if (el) el.innerHTML = '<div class="term-line prompt">root@host:~# <span class="cursor">█</span></div>';
  });
  const canvas = $('graphCanvas'); if (canvas) { const ctx = canvas.getContext('2d'); ctx.clearRect(0, 0, canvas.width, canvas.height); }
  const btn = $('btn-start-server'); if (btn) btn.disabled = false;
  $('statProxy').textContent = 'N/A'; $('statServer').textContent = 'N/A';
  graphBuilt = false; setStatus('Ready', 'idle'); hideNarration();
};

/* ── Results Capture ── */
window.startCapture = async function() {
  if (captureRunning) return; captureRunning = true;
  const tbody = $('captureTableBody'); if (tbody) tbody.innerHTML = '';
  const rows = [
    ['0.0001', '1.00', '1.00', 'Regular Ring Lattice'],
    ['0.001',  '0.93', '0.97', 'Near-regular lattice'],
    ['0.01',   '0.70', '0.88', '⭐ Small World Regime'],
    ['0.1',    '0.44', '0.52', 'Transition region'],
    ['0.5',    '0.39', '0.27', 'Nearly random'],
    ['1.0',    '0.38', '0.21', 'Erdős–Rényi Random Graph'],
  ];
  for (const r of rows) {
    await sleep(350);
    const tr = document.createElement('tr');
    const isSmallWorld = r[3].includes('⭐');
    const rowStyle = isSmallWorld ? 'background:rgba(59,130,246,0.08);' : '';
    tr.setAttribute('style', rowStyle);
    tr.innerHTML = `<td style="font-family:'JetBrains Mono',monospace;color:#06b6d4">${r[0]}</td>
                    <td style="font-family:'JetBrains Mono',monospace;color:${parseFloat(r[1]) < 0.8 ? '#22c55e' : '#94a3b8'}">${r[1]}</td>
                    <td style="font-family:'JetBrains Mono',monospace;color:${parseFloat(r[2]) > 0.7 ? '#8b5cf6' : '#94a3b8'}">${r[2]}</td>
                    <td style="color:${isSmallWorld ? '#3b82f6' : '#64748b'}">${r[3]}</td>`;
    tbody.appendChild(tr);
    animatePacket('mcmc');
  }
  captureRunning = false;
};

window.resetCapture = function() {
  captureRunning = false;
  const tbody = $('captureTableBody'); if (tbody) tbody.innerHTML = '<tr class="empty-row"><td colspan="4">Click ▶ Compute to see results across p values.</td></tr>';
};

function narrate(msg) {
  const box = $('narrationBox'); if (!box) return;
  box.textContent = '💡 ' + msg; box.style.display = 'flex';
  clearTimeout(narrate._t); narrate._t = setTimeout(hideNarration, 7000);
}
function hideNarration() { const box = $('narrationBox'); if (box) box.style.display = 'none'; }
