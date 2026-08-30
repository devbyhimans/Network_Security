# 🛡️ Network Security Labs & Interactive Exploitation Suite

Interactive cybersecurity simulations, reconnaissance tools, exploit demonstrators, and defense mechanisms based on the Computer and Network Security curriculum at Purdue University.

[![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Purdue Security](https://img.shields.io/badge/Course_Materials-Prof._Avinash_Kak-EA580C.svg)](https://engineering.purdue.edu/kak/compsec/)

---

## 📖 Course Reference & Acknowledgments

All theoretical foundations, exploit concepts, algorithmic formulations, and reference implementations featured in these laboratory simulations are based upon the lecture materials and course notes created by **Prof. Avinash Kak** (Purdue University).

🔗 **Official Course Website & Lectures:** [Purdue University Computer and Network Security (Prof. Avinash Kak)](https://engineering.purdue.edu/kak/compsec/)

---

## 🚀 Overview of Laboratory Experiments

This repository hosts live, client-side interactive simulations for 8 advanced cybersecurity experiments. Each experiment provides a graphical interface demonstrating packet flows, memory layouts, payload deliveries, and defensive mitigations.

| Experiment | Title | Core Focus & Techniques | Topics |
| :--- | :--- | :--- | :--- |
| **[EXP 16](Experiment_16/simulation/index.html)** | **Port Scanning & DoS** | Stealth TCP SYN scanning, port discovery, and TCP SYN Flood resource exhaustion attacks. | `Recon` `DoS` `TCP/IP` |
| **[EXP 17](Experiment_17/simulation/index.html)** | **DNS Spoofing** | Rogue DNS response injection, cache poisoning, and local network traffic hijacking via Perl socket scripts. | `MITM` `DNS` `Perl` |
| **[EXP 18](Experiment_18/simulation/index.html)** | **Firewalls & iptables** | Stateful packet filtering, Linux kernel `iptables` rule authoring, and default-deny perimeter policies. | `Defense` `iptables` `Linux` |
| **[EXP 19](Experiment_19/simulation/index.html)** | **SOCKS Proxy & Tunnels** | Transparent application traffic proxying through SOCKS5 gateways using Dante and `LD_PRELOAD` hooks. | `Tunnels` `SOCKS5` `Python` |
| **[EXP 21](Experiment_21/simulation/index.html)** | **Buffer Overflow & Shellcode** | Stack frame corruption, return address overwriting, bounds-checking bypasses, and x86 shellcode injection. | `Exploit` `x86` `Shellcode` |
| **[EXP 22](Experiment_22/simulation/index.html)** | **Viruses & Network Worms** | Host file infection mechanics vs. autonomous self-propagating SSH network worms. | `Malware` `Propagation` `Python` |
| **[EXP 26](Experiment_26/simulation/index.html)** | **MCMC & Botnet Topologies** | Complex distribution sampling via Metropolis-Hastings and resilient Small-World peer-to-peer command-and-control botnet modeling. | `Modeling` `MCMC` `Botnets` |
| **[EXP 27](Experiment_27/simulation/index.html)** | **Web Application Exploits** | Slowloris / Slow HTTP DoS, Authentication bypass via SQL Injection, and PHP web shell persistence. | `Web` `SQLi` `PHP` |

---

## 🛠️ Local Setup & Quick Start

To launch and explore the laboratory simulations locally:

1. **Clone the repository:**
   ```bash
   git clone https://github.com/devbyhimans/Network_Security.git
   cd Network_Security
   ```

2. **Serve with any local HTTP server:**
   
   Using Python:
   ```bash
   python -m http.server 8080
   ```
   
   Or using Node.js:
   ```bash
   npx serve .
   ```

3. **Open in browser:**
   Navigate to [http://localhost:8080](http://localhost:8080) to interact with the simulations.

---

## 👨‍💻 Author & Credits

Simulations engineered by **[HIMANSHU](https://github.com/devbyhimans)**.

*Special credit to **Prof. Avinash Kak** for the underlying course lecture series at Purdue University.*
