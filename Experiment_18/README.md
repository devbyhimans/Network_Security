<div align="center">

```text
███████╗██╗██████╗ ███████╗██╗    ██╗ █████╗ ██╗     ██╗     
██╔════╝██║██╔══██╗██╔════╝██║    ██║██╔══██╗██║     ██║     
█████╗  ██║██████╔╝█████╗  ██║ █╗ ██║███████║██║     ██║     
██╔══╝  ██║██╔══██╗██╔══╝  ██║███╗██║██╔══██║██║     ██║     
██║     ██║██║  ██║███████╗╚███╔███╔╝██║  ██║███████╗███████╗
╚═╝     ╚═╝╚═╝  ╚═╝╚══════╝ ╚══╝╚══╝ ╚═╝  ╚═╝╚══════╝╚══════╝
```

# Experiment 18 — Firewall Rules (iptables)

![Bash](https://img.shields.io/badge/Language-Bash-4EAA25?style=flat-square&logo=gnu-bash)
![Docker](https://img.shields.io/badge/Docker-Containerized-2496ED?style=flat-square&logo=docker)
![Tool](https://img.shields.io/badge/Tool-iptables-purple?style=flat-square)
![Status](https://img.shields.io/badge/For-Educational%20Use%20Only-red?style=flat-square)

> **Stateful packet filtering using Linux `iptables`. Demonstrates how to create a custom firewall chain that allows essential services (SSH, HTTP, ICMP, VPN) while rejecting all unauthorized inbound traffic.**

</div>

---

## 📑 Table of Contents

1. [What This Experiment Is About](#1-what-this-experiment-is-about)
2. [Core Concepts](#2-core-concepts)
3. [Lab Architecture](#3-lab-architecture)
4. [File Structure](#4-file-structure)
5. [File-by-File Breakdown](#5-file-by-file-breakdown)
6. [How the Firewall Rules Work](#6-how-the-firewall-rules-work)
7. [How the Simulation Works](#7-how-the-simulation-works)
8. [How to Run — Real Docker Lab](#8-how-to-run--real-docker-lab)
9. [How to Run — Browser Simulation](#9-how-to-run--browser-simulation)
10. [Results and Observations](#10-results-and-observations)
11. [Learning Outcomes](#11-learning-outcomes)
12. [Disclaimer](#12-disclaimer)

---

## 1. What This Experiment Is About

This lab explores host-based network defense using Linux `iptables`. By writing a bash script (`myfirewall.sh`), we construct a rigorous firewall policy that drops all incoming connections by default, explicitly permitting only required traffic. 

| Phase | Technique | Tool Used |
|-------|-----------|-----------|
| Defense | Stateful Packet Filtering | `iptables` |
| Testing | Connectivity Probing | `nc`, `ping` |

---

## 2. Core Concepts

### 2.1 Netfilter and iptables
Linux provides a kernel-level framework called **netfilter** for network operations. `iptables` is the user-space utility used to configure netfilter's packet filtering rules. Rules are grouped into **chains** (like `INPUT`, `FORWARD`, `OUTPUT`), which reside in **tables** (like `filter`, `nat`, `mangle`).

### 2.2 Stateful Inspection
A "stateful" firewall keeps track of active connections. Instead of writing separate rules for incoming and outgoing packets of the same conversation, we use:
`-m state --state ESTABLISHED,RELATED`
This tells the firewall: "If we initiated this connection, or if it belongs to an existing connection, allow it."

### 2.3 Default Deny Policy
A fundamental principle of security is **Default Deny** (Implicit Deny). The script explicitly defines what is allowed (`ACCEPT`), and at the very end, issues a catch-all rule that blocks everything else (`REJECT`).

---

## 3. Lab Architecture

```text
+------------------------------------------------------------------+
|                     HOST MACHINE (Windows)                       |
|  +--------------------------------------------------------------+|
|  |           Docker Bridge Network: lab_net (10.0.0.0/24)       ||
|  |                                                              ||
|  |   +-----------------+         +---------------------+       ||
|  |   |  attacker_node  |         |     victim_node     |       ||
|  |   |  IP: 10.0.0.3   |<------->|  IP: 10.0.0.8       |       ||
|  |   |                 |         |  (Firewall Applied) |       ||
|  |   +-----------------+         +---------------------+       ||
|  +--------------------------------------------------------------+|
+------------------------------------------------------------------+
```

- **attacker_node**: Used to test the firewall by sending Pings, SSH attempts, and generic TCP/UDP probes.
- **victim_node**: Runs the `myfirewall.sh` script, requiring `NET_ADMIN` capabilities to manipulate kernel `iptables` rules.

---

## 4. File Structure

```text
Experiment_18/
│
├── 📂  simulation/                 ← Interactive browser simulation folder
│   ├── 🌐  index.html             ← Interactive browser simulation (open this!)
│   ├── 🎨  style.css              ← Dark glassmorphism theme
│   └── ⚙️   simulation.js          ← Simulation logic engine
│
├── 📜  myfirewall.sh              ← Bash script to deploy iptables rules
├── 📜  run_lab.ps1                ← PowerShell script automating the Docker execution
├── 📄  firewall_results.txt       ← Test output logs from the automated run
├── 📚  Lecture18.pdf              ← Avinash Kak lecture notes on Firewalls
│
└── 📖  README.md                  ← This file
```

---

## 5. File-by-File Breakdown

### `myfirewall.sh`
- **Language**: Bash
- **Tool**: `iptables`
- **Purpose**: Creates a custom user-defined chain `myfirewall.rules` and inserts it into the main `INPUT` and `FORWARD` chains. 
- **Key Logic Snippet**:
  ```bash
  # Accept all locally generated packets
  iptables -A myfirewall.rules -p all -i lo -j ACCEPT
  
  # Accept SSH (TCP 22)
  iptables -A myfirewall.rules -p tcp --destination-port 22 -j ACCEPT
  
  # Default Deny (Reject all else)
  iptables -A myfirewall.rules -p all -j REJECT --reject-with icmp-host-prohibited
  ```
- **Usage**: `./myfirewall.sh` (requires root).

---

## 6. How the Firewall Rules Work

```text
+----------------------------------------------+
|  Incoming Packet Arrives at Network Interface|
|             |                                |
|             v                                |
|  Check against myfirewall.rules chain        |
|             |                                |
|    +---------------------------------+       |
|    |  Is it loopback (lo)?           |--YES-> ACCEPT
|    |  Is it ICMP (ping)?             |--YES-> ACCEPT
|    |  Is it SSH (tcp 22) or Web (80)?|--YES-> ACCEPT
|    |  Is it VPN/IPSec (udp 500, etc)?|--YES-> ACCEPT
|    |  Is it ESTABLISHED/RELATED?     |--YES-> ACCEPT
|    +---------------------------------+       |
|             |                                |
|             v (NO to all above)              |
|  REJECT with icmp-host-prohibited            |
+----------------------------------------------+
```

**Why it works**: `iptables` evaluates rules sequentially from top to bottom. As soon as a packet matches a rule with an `ACCEPT` or `REJECT` target, processing stops for that packet. If a packet reaches the bottom rule, it gets dropped.

---

## 7. How the Simulation Works

```text
index.html
├── Tab 1: Setup     → Creates Docker bridge and launches containers
├── Tab 2: Config    → Animates the execution of myfirewall.sh
├── Tab 3: Test      → Allows you to fire ICMP, SSH, HTTP, Telnet, and DNS traffic
├── Tab 4: Capture   → A live packet log showing ACCEPT vs REJECT outcomes
└── Tab 5: Report    → Observation table and learning outcomes
```

---

## 8. How to Run — Real Docker Lab

> All commands below are written for **Windows PowerShell**.

```powershell
# 1. Create isolated network
docker network create --subnet=10.0.0.0/24 lab_net

# 2. Launch victim container (Needs NET_ADMIN for iptables)
docker run -it --name victim_node --network lab_net --ip 10.0.0.8 --cap-add=NET_ADMIN ubuntu:latest bash

# 3. Inside Victim: Install dependencies
apt-get update && apt-get install -y iptables iputils-ping netcat-openbsd dos2unix

# 4. Launch attacker container (New PowerShell window)
docker run -it --name attacker_node --network lab_net --ip 10.0.0.3 ubuntu:latest bash

# 5. Inside Attacker: Install dependencies
apt-get update && apt-get install -y iputils-ping netcat-openbsd

# 6. Apply Firewall (on Windows Host)
docker cp myfirewall.sh victim_node:/root/
docker exec -it victim_node bash -c "cd /root && dos2unix myfirewall.sh && chmod +x myfirewall.sh && ./myfirewall.sh"

# 7. Test from Attacker
ping -c 2 10.0.0.8       # Should succeed
nc -vz 10.0.0.8 22       # Should succeed (Connection refused means allowed through FW but no daemon running)
nc -vz 10.0.0.8 23       # Should FAIL (No route to host / Prohibited)

# 8. Full cleanup
docker stop attacker_node victim_node
docker rm attacker_node victim_node
docker network rm lab_net
```

---

## 9. How to Run — Browser Simulation

1. Open **File Explorer** and navigate to:
   `C:\Users\himan\Desktop\Network_security\Experiment_18\simulation\`
2. Double-click **`index.html`** — opens in your default browser
3. Walk through the tabs: **Setup → Config Firewall → Test Traffic → Log Capture → Report**

No server, no installation, no dependencies beyond a modern browser.

---

## 10. Troubleshooting & Debugging

**Issue: `./myfirewall.sh: /bin/sh^M: bad interpreter: No such file or directory`**
- **Cause**: If the `myfirewall.sh` script is cloned or edited on a Windows machine, Git often converts the line endings to Windows format (`CRLF`). Linux containers strictly expect Unix line endings (`LF`). The `^M` represents the invisible carriage return character breaking the script.
- **Solution**: We install the `dos2unix` utility in Step 3, and run it on the script in Step 6 to silently convert the line endings back to Unix format before executing it.

---

## 11. Results and Observations

| # | Action | Tool/Command | Observed Result |
|---|--------|--------------|-----------------|
| 1 | Create Network | `docker network create` | ✅ lab_net created |
| 2 | Check Default Rules | `iptables -L` | ✅ All chains default to ACCEPT |
| 3 | Apply Script | `./myfirewall.sh` | ✅ Rules added without errors |
| 4 | Ping Test | `ping 10.0.0.8` | ✅ Replies received (Rule: `-p icmp -j ACCEPT`) |
| 5 | SSH Probe | `nc -vz 10.0.0.8 22` | ✅ Allowed through firewall |
| 6 | Telnet Probe | `nc -vz 10.0.0.8 23` | ❌ Rejected (icmp-host-prohibited) |

---

## 12. Learning Outcomes

- ✅ Understood Linux netfilter framework and `iptables` command syntax.
- ✅ Created custom user-defined chains (e.g., `myfirewall.rules`).
- ✅ Implemented stateful packet inspection (`-m state --state ESTABLISHED,RELATED`).
- ✅ Secured common services (SSH, HTTP) while ensuring VPN traffic (IPSec ESP/AH, UDP 500) functions.
- ✅ Implemented the fundamental security principle of "Default Deny" by rejecting unmatched traffic at the end of the chain.
- ✅ Used Docker `--cap-add=NET_ADMIN` to manipulate kernel networking from within a container.

---

## 13. Disclaimer

> This experiment is conducted in a **fully isolated Docker bridge network** for educational purposes only, as part of the **Avinash Kak Network Security course at Purdue University**. No packets are transmitted to external networks.
