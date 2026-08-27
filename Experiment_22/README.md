<div align="center">

```text
███╗   ███╗███████╗██╗     ██╗    ██╗ █████╗ ██████╗ ███████╗
████╗ ████║██╔════╝██║     ██║    ██║██╔══██╗██╔══██╗██╔════╝
██╔████╔██║█████╗  ██║     ██║ █╗ ██║███████║██████╔╝█████╗  
██║╚██╔╝██║██╔══╝  ██║     ██║███╗██║██╔══██║██╔══██╗██╔══╝  
██║ ╚═╝ ██║███████╗███████╗╚███╔███╔╝██║  ██║██║  ██║███████╗
╚═╝     ╚═╝╚══════╝╚══════╝ ╚══╝╚══╝ ╚═╝  ╚═╝╚═╝  ╚═╝╚══════╝
```

# Experiment 22 — Computer Viruses & Worms

![Python](https://img.shields.io/badge/Language-Python-3776AB?style=flat-square&logo=python)
![Docker](https://img.shields.io/badge/Docker-Containerized-2496ED?style=flat-square&logo=docker)
![Tool](https://img.shields.io/badge/Tool-Paramiko-purple?style=flat-square)
![Status](https://img.shields.io/badge/For-Educational%20Use%20Only-red?style=flat-square)

> **Demonstrates two fundamental classes of malicious self-propagating code: a self-replicating virus (FooVirus) that infects local files, and an autonomous network worm (AbraWorm) that spreads over SSH.**

</div>

---

## 📑 Table of Contents

1. [What This Experiment Is About](#1-what-this-experiment-is-about)
2. [Core Concepts](#2-core-concepts)
3. [Lab Architecture](#3-lab-architecture)
4. [File Structure](#4-file-structure)
5. [File-by-File Breakdown](#5-file-by-file-breakdown)
6. [How the Malware Works](#6-how-the-malware-works)
7. [How the Simulation Works](#7-how-the-simulation-works)
8. [How to Run — Real Docker Lab](#8-how-to-run--real-docker-lab)
9. [How to Run — Browser Simulation](#9-how-to-run--browser-simulation)
10. [Troubleshooting & Debugging](#10-troubleshooting--debugging)
11. [Results and Observations](#11-results-and-observations)
12. [Learning Outcomes](#12-learning-outcomes)
13. [Disclaimer](#13-disclaimer)

---

## 1. What This Experiment Is About

This lab explores malware propagation techniques. We compare a **Virus**, which requires a host file and user action to spread locally, against a **Worm**, which autonomously scans the network and brute-forces SSH to spread to new machines while exfiltrating sensitive files.

| Phase | Technique | Tool Used |
|-------|-----------|-----------|
| Local Infection | Source Code Prepending | Python I/O |
| Network Propagation | SSH Brute-force & SCP | Python `paramiko`, `scp` |

---

## 2. Core Concepts

### 2.1 Computer Virus
Malware that attaches to or modifies existing files and replicates *locally* when those files are executed. It requires a "host file" (like `.foo` files) to ride in.

### 2.2 Computer Worm
Self-contained malware that replicates *across a network* autonomously, without needing a host file. It typically exploits vulnerabilities or weak credentials to spread (e.g., SSH brute-forcing).

### 2.3 Exfiltration
The unauthorized transfer of data from a computer. AbraWorm searches for files containing the keyword `abracadabra` and uses SCP to secretly download them to the attacker.

---

## 3. Lab Architecture

```text
+------------------------------------------------------------------+
|               Docker Bridge Network: lab_net (10.0.0.0/24)       |
|                                                                  |
|  +-----------------------+    SSH Port 22    +------------------+ |
|  |     worm_node         |                   |   victim_node    | |
|  |     10.0.0.3          |                   |   10.0.0.8       | |
|  |                       |                   |                  | |
|  |  AbraWorm.py running  |──── SSH Probe ───▶|  OpenSSH server  | |
|  |  ┌───────────────┐    |                   |  ┌────────────┐  | |
|  |  │ SCP get files │◀───|───── SCP GET ─────|  data.txt       | |
|  |  │ SCP put self  │    |───── SCP PUT ─────▶|  AbraWorm.py ← | |
|  |  └───────────────┘    |                   +------------------+ |
|  +-----------------------+                                        |
+------------------------------------------------------------------+
```

---

## 4. File Structure

```text
Experiment_22/
│
├── 📂  code/                       ← Source code files
│   ├── AbraWorm.py                 ← Python SSH worm
│   ├── AbraWorm.pl                 ← Perl SSH worm
│   ├── FooVirus.py                 ← Python local virus
│   └── FooVirus.pl                 ← Perl local virus
│
├── 📂  simulation/                 ← Interactive browser simulation folder
│   ├── 🌐  index.html             ← Interactive browser simulation (open this!)
│   ├── 🎨  style.css              ← Dark glassmorphism theme
│   └── ⚙️   simulation.js          ← Simulation logic engine
│
├── 📚  Lecture22.pdf               ← Avinash Kak lecture notes
├── 📖  EXPLANATION.md              ← Detailed beginner-friendly explanation
└── 📖  README.md                   ← This file
```

---

## 5. File-by-File Breakdown

### `FooVirus.py`
- **Language**: Python
- **Purpose**: Scans the current directory for `.foo` files. Prepends its own source code to uninfected files and comments out the original code, allowing the virus to spread whenever the file is executed.

### `AbraWorm.py`
- **Language**: Python
- **Tool**: `paramiko`, `scp`
- **Purpose**: Generates random IPs, brute-forces SSH credentials, searches for files containing `abracadabra`, exfiltrates them via SCP, and uploads a copy of itself to the victim.

---

## 6. How the Malware Works

**FooVirus** uses Python's `sys.argv[0]` to read its own source code, then iterates through `glob.glob("*.foo")` to inject itself into other files.

**AbraWorm** runs in an infinite `while True` loop. It synthesizes credentials algorithmically and attempts `ssh.connect()`. If successful, it runs `ssh.exec_command("grep -ls abracadabra *")`, downloads matches using `SCPClient(ssh.get_transport()).get()`, and propagates itself using `.put()`.

---

## 7. How the Simulation Works

```text
index.html
├── Tab 1: Setup     → Creates Docker network and installs SSH/Paramiko
├── Tab 2: FooVirus  → Animates a grid of files being infected locally
├── Tab 3: AbraWorm  → Displays a network map of nodes being brute-forced
├── Tab 4: Capture   → Live packet log of SSH and SCP traffic
└── Tab 5: Report    → Observation table and learning outcomes
```

---

## 8. How to Run — Real Docker Lab

> All commands below are written for **Windows PowerShell**.

```powershell
# 1. Create isolated network
docker network create --subnet=10.0.0.0/24 lab_net

# 2. Launch worm node
docker run -it -d --name worm_node --network lab_net --ip 10.0.0.3 ubuntu:latest bash

# 3. Launch victim node
docker run -it -d --name victim_node --network lab_net --ip 10.0.0.8 ubuntu:latest bash

# 4. Install dependencies on both nodes
docker exec -it victim_node bash -c "apt-get update && apt-get install -y openssh-server && service ssh start"
docker exec -it worm_node bash -c "apt-get update && apt-get install -y python3 python3-pip && pip3 install paramiko scp"

# 5. Create target files on victim
docker exec -it victim_node bash -c "echo 'abracadabra secret data' > /root/secret1.txt"

# 6. Run the Worm (or Virus)
docker cp code/AbraWorm.py worm_node:/root/
# Run in debug mode pointing directly to 10.0.0.8 (since random IPs take too long)
docker exec -it worm_node bash -c "cd /root && python3 AbraWorm.py"

# 7. Full cleanup
docker stop worm_node victim_node
docker rm worm_node victim_node
docker network rm lab_net
```

---

## 9. How to Run — Browser Simulation

1. Open **File Explorer** and navigate to:
   `C:\Users\himan\Desktop\Network_security\Experiment_22\simulation\`
2. Double-click **`index.html`** — opens in your default browser
3. Walk through the tabs: **Setup → FooVirus Demo → AbraWorm Attack → Packet Capture → Report**

No server, no installation, no dependencies beyond a modern browser.

---

## 10. Troubleshooting & Debugging

**Issue: `paramiko.AuthenticationException`**
- **Cause**: The brute-force synthesis did not generate the correct credentials for the victim.
- **Solution**: For lab testing, edit `AbraWorm.py` to hardcode the victim's IP and password rather than waiting for the random generator to hit it.

**Issue: `ModuleNotFoundError: No module named 'paramiko'`**
- **Cause**: The Python SSH libraries are missing.
- **Solution**: Run `pip3 install paramiko scp`.

---

## 11. Results and Observations

| # | Action | Tool/Command | Observed Result |
|---|--------|--------------|-----------------|
| 1 | Local Infection | `python3 FooVirus.py` | ❌ `.foo` files overwritten with virus code |
| 2 | SSH Brute Force | `python3 AbraWorm.py` | ❌ Credentials guessed successfully |
| 3 | Exfiltration | SCP GET | ❌ `secret1.txt` stolen from victim |
| 4 | Propagation | SCP PUT | ❌ `AbraWorm.py` copied to victim |

---

## 12. Learning Outcomes

- ✅ Differentiated between virus and worm replication mechanisms.
- ✅ Understood how self-replicating code reads its own source.
- ✅ Simulated an SSH brute-force attack using Python's `paramiko` library.
- ✅ Analyzed automated data exfiltration using the Secure Copy Protocol (SCP).
- ✅ Explored countermeasures: File Integrity Monitoring, Key-based SSH Auth, and Fail2Ban.

---

## 13. Disclaimer

> This experiment is conducted in a **fully isolated Docker bridge network** for educational purposes only, as part of the **Avinash Kak Network Security course at Purdue University**. Do not use these techniques against systems you do not own.
