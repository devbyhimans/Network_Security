/* ═══════════════════════════════════════════════════
   Experiment 21 — Stack Buffer Overflow Simulation JS
   ═══════════════════════════════════════════════════ */

'use strict';

/* ── Utilities ── */
const sleep = ms => new Promise(r => setTimeout(r, ms));
const $ = id => document.getElementById(id);

/* ── State ── */
let setupDone = 0; const SETUP_TOTAL = 6;
let overflowRunning = false;
let captureRunning  = false;
let packetCount = 0;

/* ── Footer clock ── */
function updateClock() {
  const el = $('footerTime');
  if (el) el.textContent = new Date().toLocaleTimeString();
}
setInterval(updateClock, 1000); updateClock();

/* ── Tab switching ── */
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    btn.classList.add('active');
    $('tab-' + btn.dataset.tab).classList.add('active');
  });
});

/* ── Packet animation ── */
function animatePacket(type) {
  const lane = $('packetsContainer');
  if (!lane) return;
  const dot = document.createElement('div');
  dot.className = 'packet-dot ' + type;
  dot.style.left = '0px';
  lane.appendChild(dot);
  const w = lane.offsetWidth - 14;
  let pos = 0;
  const iv = setInterval(() => {
    pos += 6;
    dot.style.left = pos + 'px';
    if (pos >= w) { clearInterval(iv); dot.remove(); }
  }, 20);
  packetCount++;
  const s = $('statPackets'); if (s) s.textContent = packetCount;
}

/* ── Status updates ── */
function setStatus(text, cls) {
  const dot = document.querySelector('.status-dot');
  const tx  = $('statusText');
  if (dot) { dot.className = 'status-dot ' + cls; }
  if (tx)  { tx.textContent = text; }
}

/* ── Teaching popup ── */
const POPUPS = {
  create_network: { icon: '🌐', title: 'Docker Bridge Network', body: 'Creates an isolated L2 network <b>lab_net</b> (10.0.0.0/24). No traffic can reach the real internet — safe for buffer overflow demos!' },
  launch_victim:  { icon: '📦', title: 'Lab Container', body: 'Ubuntu container that will compile and run all the vulnerable C programs. Uses <code>--ip 10.0.0.3</code> for a deterministic address.' },
  install_tools:  { icon: '🔧', title: 'GCC Multilib + GDB', body: '<b>gcc-multilib</b> enables <code>-m32</code> to compile 32-bit binaries on a 64-bit host. <b>gdb</b> lets us inspect stack memory directly.' },
  copy_files:     { icon: '📋', title: 'Source Files', body: 'Copies <code>buffover.c</code>, <code>buffover4.c</code>, <code>exploit3.c</code>, and <code>overflowexample.c</code> into the container.' },
  compile:        { icon: '⚙️', title: '-fno-stack-protector', body: 'The <b>stack protector</b> (GCC canary) would detect overflow and abort. We disable it + use <code>-m32</code> for 32-bit x86 stack layout matching Aleph One\'s paper.' },
  disable_aslr:   { icon: '🎯', title: 'Disable ASLR', body: '<b>Address Space Layout Randomization</b> randomizes stack addresses each run. Writing <code>0</code> to <code>randomize_va_space</code> makes addresses deterministic so our hardcoded return address works.' },
};

function showTeachingPopup(cmdKey) {
  const p = POPUPS[cmdKey]; if (!p) return;
  const ov = $('teachingOverlay'); if (!ov) return;
  ov.innerHTML = `<div class="teaching-popup">
    <div class="popup-header"><span class="popup-icon">${p.icon}</span><span class="popup-title">${p.title}</span>
    <button class="popup-close" onclick="closeTeachingPopup()">✕ Close</button></div>
    <div class="popup-body">${p.body}</div></div>`;
  ov.style.display = 'flex';
}
window.closeTeachingPopup = function() {
  const ov = $('teachingOverlay'); if (ov) ov.style.display = 'none';
};

/* ── Terminal helpers ── */
function addLine(termId, text, cls = 'out') {
  const body = $(termId); if (!body) return;
  const div = document.createElement('div');
  div.className = 'term-line ' + cls;
  div.innerHTML = text;
  body.appendChild(div);
  body.scrollTop = body.scrollHeight;
}

/* ── SETUP ── */
const SETUP_OUTPUTS = {
  create_network: [
    { t: 'prompt', l: 'root@host:~# docker network create --subnet=10.0.0.0/24 lab_net' },
    { t: 'success', l: '3a8f2b9c4d1e7f6a5b0c8d3e2f1a9b4c7d6e5f8a2b3c4d' },
    { t: 'success', l: '✓ Network lab_net created (10.0.0.0/24)' },
  ],
  launch_victim: [
    { t: 'prompt', l: 'root@host:~# docker run --name exploit_node --network lab_net --ip 10.0.0.3 ubuntu:latest bash' },
    { t: 'out', l: 'Unable to find image \'ubuntu:latest\' locally' },
    { t: 'out', l: 'latest: Pulling from library/ubuntu' },
    { t: 'out', l: 'Digest: sha256:1b8d8ff4... Status: Downloaded' },
    { t: 'success', l: '✓ Container exploit_node started (10.0.0.3)' },
  ],
  install_tools: [
    { t: 'prompt', l: 'root@exploit_node:~# apt install -y gcc gcc-multilib gdb' },
    { t: 'out', l: 'Reading package lists... Done' },
    { t: 'out', l: 'The following NEW packages will be installed: gcc gcc-multilib gdb' },
    { t: 'out', l: 'Unpacking gcc (12.2.0) ...' },
    { t: 'out', l: 'Unpacking gdb (13.1-3) ...' },
    { t: 'success', l: '✓ GCC multilib + GDB installed successfully' },
  ],
  copy_files: [
    { t: 'prompt', l: 'root@host:~# docker cp buffover.c buffover2.c buffover4.c exploit3.c overflowexample.c shellcodeasm3.c exploit_node:/root/' },
    { t: 'success', l: 'Successfully copied 6 files to exploit_node:/root/' },
  ],
  compile: [
    { t: 'prompt', l: 'root@exploit_node:~# gcc -fno-stack-protector -m32 -o overflowexample overflowexample.c' },
    { t: 'success', l: '✓ overflowexample compiled (32-bit, no stack protector)' },
    { t: 'prompt', l: 'root@exploit_node:~# gcc -fno-stack-protector -m32 -o exploit3 exploit3.c' },
    { t: 'success', l: '✓ exploit3 compiled (32-bit, no stack protector)' },
    { t: 'prompt', l: 'root@exploit_node:~# gcc -fno-stack-protector -m32 -o buffover4 buffover4.c' },
    { t: 'success', l: '✓ buffover4 compiled successfully' },
  ],
  disable_aslr: [
    { t: 'prompt', l: 'root@exploit_node:~# echo 0 > /proc/sys/kernel/randomize_va_space' },
    { t: 'success', l: '✓ ASLR disabled — stack addresses are now deterministic' },
    { t: 'warn', l: '⚠ WARNING: This disables a kernel security feature. For educational use only!' },
  ],
};

window.runSetupCmd = async function(btn) {
  const item = btn.closest('.cmd-item');
  const key  = item.dataset.cmd;
  if (item.classList.contains('done')) return;
  btn.disabled = true;
  item.classList.add('running');
  showTeachingPopup(key);
  const lines = SETUP_OUTPUTS[key] || [];
  for (const ln of lines) {
    await sleep(350 + Math.random() * 200);
    addLine('setupTerminalBody', ln.l, ln.t === 'prompt' ? 'cmd' : ln.t);
    animatePacket(ln.t === 'success' ? 'ping' : 'scan');
  }
  item.classList.remove('running');
  item.classList.add('done');
  setupDone++;
  const pct = Math.round((setupDone / SETUP_TOTAL) * 100);
  const bar = $('setupProgress'); if (bar) bar.style.width = pct + '%';
  const lbl = $('setupProgressPct'); if (lbl) lbl.textContent = setupDone + ' / ' + SETUP_TOTAL + ' steps';
  if (setupDone === SETUP_TOTAL) {
    setStatus('Lab Ready', 'active');
    $('attackerIndicator').classList.add('on');
    $('victimIndicator').classList.add('on');
    $('statPhase').textContent = 'Setup Done';
    $('statServer').textContent = 'Compiled';
  }
};

/* ── RECON — Stack Frame ── */
window.runRecon = async function() {
  const btn = $('btn-recon'); if (btn) btn.disabled = true;
  setStatus('Analyzing Stack', 'idle');
  $('statPhase').textContent = 'Stack Recon';
  animatePacket('scan');

  const lines = [
    { t: 'prompt', l: 'root@exploit_node:~# gdb -q overflowexample' },
    { t: 'out',    l: 'Reading symbols from overflowexample...' },
    { t: 'cmd',    l: '(gdb) break proc' },
    { t: 'success',l: 'Breakpoint 1 at 0x8049186: file overflowexample.c, line 9.' },
    { t: 'cmd',    l: '(gdb) run "AAAA"' },
    { t: 'out',    l: 'Breakpoint 1, proc (str=0xbfff0100 "AAAA") at overflowexample.c:9' },
    { t: 'cmd',    l: '(gdb) info frame' },
    { t: 'out',    l: 'Stack level 0, frame at 0xbfff0030:' },
    { t: 'out',    l: ' eip = 0x8049186 in proc (overflowexample.c:9)' },
    { t: 'out',    l: ' saved eip = 0x80491c3' },
    { t: 'out',    l: ' called by frame at 0xbfff0050' },
    { t: 'out',    l: ' Arglist at 0xbfff0028, args: str=0xbfff0100 "AAAA"' },
    { t: 'out',    l: ' Locals at 0xbfff0028, Previous frame\'s sp is 0xbfff0030' },
    { t: 'cmd',    l: '(gdb) x/20xw $esp' },
    { t: 'out',    l: '0xbfff0010: 0x41414141  0x00000000  0x00000000  0xbfff0100' },
    { t: 'out',    l: '0xbfff0020: 0xbfff0028  0x080491c3  0x00000002  0xbfff00c4' },
    { t: 'success',l: '✓ Stack frame mapped. Saved EIP at 0xbfff0024 = 0x080491c3' },
  ];

  for (const ln of lines) {
    await sleep(300 + Math.random() * 200);
    addLine('reconTerminalBody', ln.l, ln.t);
    if (ln.t === 'out') animatePacket('scan');
  }

  // Animate stack visualization
  const stackVis = $('stackVis');
  if (stackVis) {
    const rows = stackVis.querySelectorAll('.stack-row');
    for (const row of rows) {
      await sleep(300);
      row.style.transform = 'translateX(6px)';
      setTimeout(() => { row.style.transform = ''; row.style.transition = 'transform 0.3s'; }, 200);
    }
  }

  $('attackerIndicator').classList.add('on');
  $('statPhase').textContent = 'Stack Mapped';
  narrate('Stack frame mapped! The return address (saved EIP) sits 4 bytes above the saved frame pointer.');
};

window.resetRecon = function() {
  $('reconTerminalBody').innerHTML = '<div class="term-line prompt">root@exploit_node:~# <span class="cursor">█</span></div>';
  const btn = $('btn-recon'); if (btn) btn.disabled = false;
  setStatus('Ready', 'idle');
  hideNarration();
};

/* ── ATTACK ── */
window.runOverflow = async function() {
  if (overflowRunning) return;
  overflowRunning = true;
  const btn = $('btn-overflow'); if (btn) btn.disabled = true;
  setStatus('Overflowing Stack!', 'attack');
  $('statPhase').textContent = 'Overflow';
  $('victimCard').classList.add('stressed');
  $('victimIndicator').classList.add('red');

  // Phase 1: buffover4 crash
  const p1 = [
    { t: 'prompt', l: 'root@exploit_node:~# ./buffover4 "ABCDEFGHIJ"' },
    { t: 'out',    l: 'You entered: ABCDEFGHIJ' },
    { t: 'success',l: 'Program exited normally (string fits buf[4]+padding)' },
    { t: 'prompt', l: 'root@exploit_node:~# ./buffover4 "AAAAAAAAAAAAA"' },
    { t: 'out',    l: 'You entered: AAAAAAAAAAAAA' },
    { t: 'warn',   l: '\n\nWhat? I was not supposed to be called!\n' },
    { t: 'warn',   l: '↑ bar() was executed despite no explicit call!' },
  ];

  let fill = 0;
  for (const ln of p1) {
    await sleep(400);
    addLine('term-victim-attack', ln.l, ln.t);
    fill = Math.min(fill + 15, 65);
    const m = $('overflowMeter'); if (m) m.style.width = fill + '%';
    $('meterPct').textContent = fill + '%';
    animatePacket('overflow');
  }
  await sleep(300);
  // overflow to 100%
  for (let i = fill; i <= 100; i += 5) {
    await sleep(80);
    const m = $('overflowMeter'); if (m) m.style.width = i + '%';
    $('meterPct').textContent = i + '%';
    animatePacket('overflow');
  }
  $('statProxy').textContent = 'OVERFLOW';
  $('statServer').textContent = 'RET CLOBBERED';
  narrate('Return address overwritten! The program jumped to bar() which was never explicitly called!');

  // Unlock shellcode button
  const sb = $('btn-shellcode'); if (sb) sb.disabled = false;
};

window.runShellcode = async function() {
  const btn = $('btn-shellcode'); if (btn) btn.disabled = true;
  setStatus('Injecting Shellcode!', 'attack');
  $('statPhase').textContent = 'Shellcode';

  const lines = [
    { t: 'prompt', l: 'root@exploit_node:~# ./exploit3 100' },
    { t: 'out',    l: '[*] ESP = 0xbffe9c44' },
    { t: 'out',    l: '[*] Estimated RET = 0xbffe9ca8 (ESP + 100)' },
    { t: 'out',    l: '[*] Filling 80-byte payload buffer:' },
    { t: 'out',    l: '    Bytes  0-19  : 0x90 0x90 0x90 ... (NOP sled)' },
    { t: 'cmd',    l: '    Bytes 20-42  : \\x31\\xc0\\x50\\x68\\x2f\\x2f\\x73\\x68... (shellcode)' },
    { t: 'cmd',    l: '    Bytes 43-79  : 0xa8 0x9c 0xfe 0xbf (ret addr × 9)' },
    { t: 'out',    l: '[*] Calling execve("./overflowexample", payload, NULL)' },
    { t: 'out',    l: 'strcpy copied 80 bytes into buf[50] — 30 bytes overflow!' },
    { t: 'success', l: '✓ Saved EIP overwritten with 0xbffe9ca8' },
    { t: 'success', l: '✓ Execution jumped into NOP sled' },
    { t: 'success', l: '✓ Shellcode reached: execve("/bin//sh", ...)' },
    { t: 'warn',   l: '# Shell spawned!' },
    { t: 'warn',   l: 'sh-5.2# id' },
    { t: 'success', l: 'uid=0(root) gid=0(root) groups=0(root)' },
    { t: 'warn',   l: 'sh-5.2# whoami' },
    { t: 'success', l: 'root' },
  ];

  let shellFill = 0;
  for (const ln of lines) {
    await sleep(350 + Math.random() * 200);
    addLine('term-attacker-attack', ln.l, ln.t);
    shellFill = Math.min(shellFill + 8, 100);
    const m = $('shellMeter'); if (m) m.style.width = shellFill + '%';
    $('shellPct').textContent = shellFill + '%';
    animatePacket('shell');
  }

  setStatus('Shell Spawned!', 'attack');
  $('statPhase').textContent = 'ROOT SHELL';
  narrate('🐚 Shell spawned with root privileges via shellcode injection into the vulnerable overflowexample binary!');
  overflowRunning = false;
};

window.resetAttack = function() {
  overflowRunning = false;
  ['term-victim-attack','term-attacker-attack'].forEach(id => {
    const el = $(id); if (el) el.innerHTML = '<div class="term-line prompt">root@exploit_node:~# <span class="cursor">█</span></div>';
  });
  const m1 = $('overflowMeter'); if (m1) m1.style.width = '0%';
  const m2 = $('shellMeter');    if (m2) m2.style.width = '0%';
  $('meterPct').textContent = '0%';
  $('shellPct').textContent = '0%';
  $('victimCard').classList.remove('stressed');
  $('victimIndicator').className = 'node-indicator';
  const btn = $('btn-overflow'); if (btn) btn.disabled = false;
  const sb  = $('btn-shellcode'); if (sb) sb.disabled = true;
  setStatus('Ready', 'idle');
  hideNarration();
};

/* ── GDB CAPTURE ── */
window.startCapture = async function() {
  if (captureRunning) return; captureRunning = true;
  const tbody = $('captureTableBody');
  if (tbody) tbody.innerHTML = '';

  const rows = [
    ['0xbfff0010', 'buf[0..3]',    '0x00000000', '0x41414141', 'ok'],
    ['0xbfff0014', 'buf[4..7]',    '0x00000000', '0x41414141', 'ok'],
    ['0xbfff0018', 'buf[8..11]',   '0x00000000', '0x41414141', 'ok'],
    ['0xbfff001c', 'buf[48..50]',  '0x00000000', '0x41414141', 'ok'],
    ['0xbfff0020', 'Saved %ebp',   '0xbfff0050', '0x41414141', 'warn'],
    ['0xbfff0024', 'Return Addr',  '0x080491c3', '0xbffe9ca8', 'err'],
    ['0xbfff0028', 'arg: str ptr', '0xbfff0100', '0xbffe9ca8', 'err'],
  ];

  for (const r of rows) {
    await sleep(350);
    const tr = document.createElement('tr');
    const cls = r[4] === 'err' ? 'res-err' : (r[4] === 'warn' ? 'res-warn' : 'res-ok');
    const mark = r[4] === 'err' ? '💀 OVERWRITTEN' : (r[4] === 'warn' ? '⚠ Corrupted' : '✓ OK');
    tr.innerHTML = `<td style="font-family:'JetBrains Mono',monospace;color:#64748b">${r[0]}</td>
                    <td>${r[1]}</td>
                    <td style="font-family:'JetBrains Mono',monospace;color:#22c55e">${r[2]}</td>
                    <td style="font-family:'JetBrains Mono',monospace;color:#ef4444">${r[3]}</td>
                    <td class="${cls}">${mark}</td>`;
    tbody.appendChild(tr);
    animatePacket(r[4] === 'err' ? 'overflow' : 'scan');
  }
  captureRunning = false;
};

window.resetCapture = function() {
  captureRunning = false;
  const tbody = $('captureTableBody');
  if (tbody) tbody.innerHTML = '<tr class="empty-row"><td colspan="5">Click ▶ Run GDB Session to analyze stack memory.</td></tr>';
};

/* ── NARRATION ── */
function narrate(msg) {
  const box = $('narrationBox');
  if (!box) return;
  box.textContent = '💡 ' + msg;
  box.style.display = 'flex';
  clearTimeout(narrate._t);
  narrate._t = setTimeout(hideNarration, 7000);
}
function hideNarration() {
  const box = $('narrationBox'); if (box) box.style.display = 'none';
}
