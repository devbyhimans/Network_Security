// Tab Switching Logic
function switchTab(tabId) {
    document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
    document.getElementById(tabId).classList.add('active');
    document.querySelector(`.tab-btn[onclick="switchTab('${tabId}')"]`).classList.add('active');
    
    // Update phase in stats
    document.getElementById('stat-phase').textContent = tabId.charAt(0).toUpperCase() + tabId.slice(1);
}

// Global State
const state = {
    packetsSent: 0,
    blockedPackets: 0,
    allowedPackets: 0,
    firewallActive: false
};

function updateStats() {
    document.getElementById('stat-sent').textContent = state.packetsSent;
    document.getElementById('stat-blocked').textContent = state.blockedPackets;
    document.getElementById('stat-allowed').textContent = state.allowedPackets;
}

// Helper to write to terminal with optional typing effect
async function writeToTerm(termId, text, type = 'out', delay = 0) {
    const term = document.getElementById(termId);
    const line = document.createElement('div');
    line.className = 'term-line term-' + type;
    term.appendChild(line);
    
    if (delay > 0) {
        for (let i = 0; i < text.length; i++) {
            line.innerHTML += text.charAt(i);
            await new Promise(r => setTimeout(r, delay));
        }
    } else {
        line.innerHTML = text;
    }
    term.scrollTop = term.scrollHeight;
}

function promptCommand(termId, cmd) {
    const term = document.getElementById(termId);
    const line = document.createElement('div');
    line.className = 'term-line';
    line.innerHTML = `<span class="term-prompt">root@container:~#</span><span class="term-cmd">${cmd}</span>`;
    term.appendChild(line);
    term.scrollTop = term.scrollHeight;
}

// Setup Steps Logic
async function runSetupCmd(btnElement, stepNum) {
    btnElement.disabled = true;
    btnElement.textContent = "Running...";
    
    const steps = {
        1: async () => {
            promptCommand('term-setup', 'docker network create --subnet=10.0.0.0/24 lab_net');
            await new Promise(r => setTimeout(r, 600));
            writeToTerm('term-setup', '5b98a34... lab_net');
            writeToTerm('term-setup', 'Network lab_net created successfully.', 'out');
        },
        2: async () => {
            promptCommand('term-setup', 'docker run -it --name victim_node --network lab_net --ip 10.0.0.8 --cap-add=NET_ADMIN ubuntu:latest bash');
            await new Promise(r => setTimeout(r, 800));
            writeToTerm('term-setup', 'Pulling from library/ubuntu... Done');
            writeToTerm('term-setup', 'root@victim_node:/#', 'prompt');
            document.getElementById('node-victim').classList.add('online');
            document.getElementById('fw-wall').style.opacity = '0.3';
        },
        3: async () => {
            promptCommand('term-setup', 'docker run -it --name attacker_node --network lab_net --ip 10.0.0.3 ubuntu:latest bash');
            await new Promise(r => setTimeout(r, 800));
            writeToTerm('term-setup', 'Pulling from library/ubuntu... Done');
            writeToTerm('term-setup', 'root@attacker_node:/#', 'prompt');
            document.getElementById('node-attacker').classList.add('online');
        },
        4: async () => {
            promptCommand('term-setup', 'iptables -L');
            await new Promise(r => setTimeout(r, 400));
            writeToTerm('term-setup', 'Chain INPUT (policy ACCEPT)');
            writeToTerm('term-setup', 'target     prot opt source               destination');
            writeToTerm('term-setup', 'Chain FORWARD (policy ACCEPT)');
            writeToTerm('term-setup', 'target     prot opt source               destination');
            writeToTerm('term-setup', 'Chain OUTPUT (policy ACCEPT)');
            writeToTerm('term-setup', 'target     prot opt source               destination');
        }
    };
    
    await steps[stepNum]();
    btnElement.textContent = "Done";
    btnElement.style.background = "var(--accent-green)";
    btnElement.style.color = "#fff";
}

// Firewall Activation
async function activateFirewall() {
    const btn = document.getElementById('btn-fw-activate');
    btn.disabled = true;
    
    promptCommand('term-fw', './myfirewall.sh');
    
    const outputLines = [
        "Flushing previous rules...",
        "Creating chain myfirewall.rules...",
        "Adding rule: ACCEPT all loopback",
        "Adding rule: ACCEPT all ICMP",
        "Adding rule: ACCEPT ESP/AH (VPN)",
        "Adding rule: ACCEPT UDP 500, 10000",
        "Adding rule: ACCEPT TCP 443 (HTTPS)",
        "Adding rule: ACCEPT UDP 5353 (mDNS)",
        "Adding rule: ACCEPT UDP 631 (IPP)",
        "Adding rule: ACCEPT ESTABLISHED, RELATED",
        "Adding rule: ACCEPT TCP 22 (SSH)",
        "Adding rule: ACCEPT TCP 80 (HTTP)",
        "Adding rule: REJECT all other incoming packets",
        "Inserting chain into INPUT and FORWARD...",
        "Firewall rules applied successfully."
    ];
    
    for (const line of outputLines) {
        await new Promise(r => setTimeout(r, 200));
        writeToTerm('term-fw', line);
    }
    
    state.firewallActive = true;
    document.getElementById('fw-wall').style.opacity = '1';
    document.getElementById('fw-wall').style.boxShadow = '0 0 15px var(--accent-red)';
    document.getElementById('fw-wall').style.background = 'var(--accent-red)';
    btn.textContent = "Firewall Active";
    btn.style.background = "var(--accent-green)";
}

// Traffic Testing Logic
function animatePacket(type, result) {
    const lane = document.querySelector('.packet-lane');
    const dot = document.createElement('div');
    dot.className = `packet-dot ${result}`;
    lane.appendChild(dot);
    
    let pos = 0;
    const endPos = lane.clientWidth;
    const step = endPos / 30; // 30 frames
    
    const interval = setInterval(() => {
        pos += step;
        dot.style.left = pos + 'px';
        
        if (pos >= endPos - 20) {
            clearInterval(interval);
            setTimeout(() => dot.remove(), 200);
            
            // Visual feedback on firewall
            if (result === 'dropped') {
                const fw = document.getElementById('fw-wall');
                fw.style.boxShadow = '0 0 30px #ef4444';
                setTimeout(() => fw.style.boxShadow = '0 0 15px #ef4444', 200);
            } else {
                const victim = document.getElementById('node-victim');
                victim.style.boxShadow = '0 0 30px #22c55e';
                setTimeout(() => victim.style.boxShadow = 'none', 200);
            }
        }
    }, 30);
}

async function sendTraffic() {
    if (!state.firewallActive) {
        alert("Please activate the firewall in the 'Config' tab first!");
        return;
    }
    
    const btn = document.getElementById('btn-send');
    btn.disabled = true;
    
    const trafficType = document.getElementById('traffic-type').value;
    
    // Define rule outcomes based on myfirewall.sh
    const rules = {
        'icmp': { port: 'N/A', result: 'allowed', protocol: 'ICMP', cmd: 'ping -c 1 10.0.0.8' },
        'ssh': { port: '22', result: 'allowed', protocol: 'TCP', cmd: 'nc -vz 10.0.0.8 22' },
        'http': { port: '80', result: 'allowed', protocol: 'TCP', cmd: 'nc -vz 10.0.0.8 80' },
        'https': { port: '443', result: 'allowed', protocol: 'TCP', cmd: 'nc -vz 10.0.0.8 443' },
        'telnet': { port: '23', result: 'dropped', protocol: 'TCP', cmd: 'nc -vz 10.0.0.8 23' },
        'dns': { port: '53', result: 'dropped', protocol: 'UDP', cmd: 'nc -vzu 10.0.0.8 53' }
    };
    
    const test = rules[trafficType];
    promptCommand('term-test', test.cmd);
    
    state.packetsSent++;
    animatePacket('test', test.result);
    
    await new Promise(r => setTimeout(r, 1000));
    
    if (test.result === 'allowed') {
        state.allowedPackets++;
        if (trafficType === 'icmp') {
            writeToTerm('term-test', '64 bytes from 10.0.0.8: icmp_seq=1 ttl=64 time=0.038 ms');
        } else {
            writeToTerm('term-test', `Connection to 10.0.0.8 ${test.port} port [${test.protocol.toLowerCase()}] succeeded!`);
        }
    } else {
        state.blockedPackets++;
        if (trafficType === 'icmp') {
            writeToTerm('term-test', 'From 10.0.0.8 icmp_seq=1 Destination Host Prohibited');
        } else {
            writeToTerm('term-test', `nc: connect to 10.0.0.8 port ${test.port} (${test.protocol.toLowerCase()}) failed: Connection refused`);
        }
    }
    
    updateStats();
    
    // Add to Capture Tab
    addCaptureRow(test);
    
    btn.disabled = false;
}

function addCaptureRow(test) {
    const tbody = document.getElementById('capture-body');
    const tr = document.createElement('tr');
    
    const time = new Date().toISOString().split('T')[1].slice(0,12);
    
    let info = '';
    if (test.result === 'allowed') {
        info = `${test.protocol} ${test.port} [ACCEPTED]`;
        tr.style.color = 'var(--accent-green)';
    } else {
        info = `${test.protocol} ${test.port} [REJECTED (ICMP Prohibited)]`;
        tr.style.color = 'var(--accent-red)';
    }
    
    tr.innerHTML = `
        <td>${time}</td>
        <td>10.0.0.3</td>
        <td>10.0.0.8</td>
        <td>${test.protocol}</td>
        <td>${info}</td>
    `;
    
    tbody.insertBefore(tr, tbody.firstChild);
}

// Initialize stats
updateStats();
