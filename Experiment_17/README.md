<div align="center">

```text
██████╗ ███╗   ██╗███████╗    ███████╗██████╗  ██████╗  ██████╗ ███████╗
██╔══██╗████╗  ██║██╔════╝    ██╔════╝██╔══██╗██╔═══██╗██╔═══██╗██╔════╝
██║  ██║██╔██╗ ██║███████╗    ███████╗██████╔╝██║   ██║██║   ██║█████╗  
██║  ██║██║╚██╗██║╚════██║    ╚════██║██╔═══╝ ██║   ██║██║   ██║██╔══╝  
██████╔╝██║ ╚████║███████║    ███████║██║     ╚██████╔╝╚██████╔╝██║     
╚═════╝ ╚═╝  ╚═══╝╚══════╝    ╚══════╝╚═╝      ╚═════╝  ╚═════╝ ╚═╝     
```

# Experiment 17 — DNS Spoofing Attack

![Perl](https://img.shields.io/badge/Language-Perl-blue?style=flat-square)
![Docker](https://img.shields.io/badge/Docker-Containerized-2496ED?style=flat-square&logo=docker)
![Tool](https://img.shields.io/badge/Tool-Net%3A%3ADNS%20%2B%20Net%3A%3ARawIP-purple?style=flat-square)
![Status](https://img.shields.io/badge/For-Educational%20Use%20Only-red?style=flat-square)

> **DNS Cache Poisoning by flooding a victim's DNS resolver with spoofed response packets carrying forged Transaction IDs — demonstrating the race condition at the heart of the Kaminsky Attack.**

</div>

---

## 📚 Table of Contents

1. [What This Experiment Is About](#what-this-experiment-is-about)
2. [Core Concepts](#core-concepts)
3. [Lab Architecture](#lab-architecture)
4. [File Structure](#file-structure)
5. [File-by-File Breakdown](#file-by-file-breakdown)
6. [How DNS Spoofing Works](#how-dns-spoofing-works)
7. [How the Simulation Works](#how-the-simulation-works)
8. [How to Run — Real Docker Lab](#how-to-run--real-docker-lab)
9. [How to Run — Browser Simulation](#how-to-run--browser-simulation)
10. [Results and Observations](#results-and-observations)
11. [Learning Outcomes](#learning-outcomes)
12. [Disclaimer](#disclaimer)

---

## 1. What This Experiment Is About

This experiment demonstrates a **DNS Spoofing Attack**, specifically **DNS Cache Poisoning**. The attacker crafts forged UDP packets that appear to be legitimate DNS responses from a trusted nameserver, but actually redirect a target domain to a rogue (attacker-controlled) IP address. The attack exploits the fundamental weakness of classic DNS: responses are authenticated only by a 16-bit Transaction ID (TxID) with no cryptographic verification.

| Phase | Technique | Tool Used |
|-------|-----------|-----------|
| Recon | DNS query probing, port scan | `nmap`, `dig` |
| Attack | Flooding spoofed DNS A-record responses | `dns_spoofing_attack.pl`, `dns_fake_response.pl` |
| Monitor | Packet capture on victim interface | `tcpdump` |
| Result | Victim cache poisoned → MITM achieved | — |

---

## 2. Core Concepts

### 2.1 How DNS Works (Normal Flow)

DNS (Domain Name System) translates human-readable domain names into IP addresses. When a client wants to visit `moonshine.ecn.purdue.edu`:

```
Client                   Resolver              Authoritative NS
  |                          |                         |
  |--- Query: A record? ---->|                         |
  |                          |--- UDP Query TxID:1234 >|
  |                          |<-- UDP Response --------|
  |<-- IP: 128.46.188.56 ----|                         |
```

The resolver **caches** the result for TTL seconds (often 86400 = 1 day) to avoid repeated lookups.

### 2.2 The Transaction ID Vulnerability

Each DNS query includes a 16-bit **Transaction ID** (TxID). The resolver matches responses to queries by this TxID. With only 65,536 possible values, an attacker can:

1. Observe or guess the TxID a resolver will use for its next query
2. Flood the resolver with forged responses containing many different TxIDs
3. Win a **race condition** — if the spoofed response arrives before the legitimate one AND matches the TxID, the cache is poisoned

### 2.3 DNS Cache Poisoning

```
Attacker (spoofed as legit DNS: 192.168.1.105)    Victim Resolver
  |---- DNS Response TxID:20  moonshine→ rogue --->|
  |---- DNS Response TxID:21  moonshine→ rogue --->|   <-- MATCH!
  |
Real DNS Server (192.168.1.105)                    Victim Resolver
  |<--- DNS Response TxID:21  moonshine→ legit ----|   <-- TOO LATE
                                                    |
                                         Cache: moonshine = 192.168.1.101 (POISONED)
```

Once poisoned, all clients using that resolver will be silently redirected to the attacker's server.

### 2.4 Net::RawIP and Raw Sockets

The Perl `Net::RawIP` module allows crafting IP packets at Layer 3 with **complete control** over every header field — including spoofing the source IP address. This requires root privileges and `CAP_NET_RAW`. This is why Docker must be launched with `--cap-add=NET_RAW`.

---

## 3. Lab Architecture

```
+------------------------------------------------------------------+
|                     HOST MACHINE (Windows)                       |
|  +--------------------------------------------------------------+|
|  |         Docker Bridge Network: lab_net (10.0.0.0/24)         ||
|  |                                                              ||
|  |   +-----------------+         +---------------------+       ||
|  |   |  attacker_node  |         |    victim_node      |       ||
|  |   |  IP: 10.0.0.3   |-------->|  IP: 10.0.0.8      |       ||
|  |   |  NET_RAW        |         |  bind9 resolver :53 |       ||
|  |   |  NET_ADMIN      |         +---------------------+       ||
|  |   |  Perl scripts   |                   |                   ||
|  |   +-----------------+         +---------------------+       ||
|  |         |                     |    Rogue Server     |       ||
|  |         +------------------->|  IP: 192.168.1.101  |       ||
|  |                               |  Attacker-controlled|       ||
|  |                               +---------------------+       ||
|  +--------------------------------------------------------------+|
+------------------------------------------------------------------+
```

- **attacker_node** (10.0.0.3): runs Perl scripts, has `NET_RAW` + `NET_ADMIN` Linux capabilities
- **victim_node** (10.0.0.8): runs bind9 or acts as a DNS resolver, receives spoofed UDP packets
- **Legit DNS** (192.168.1.105 spoofed): attacker masquerades as this server
- **Rogue Server** (192.168.1.101): the malicious redirect destination

---

## 4. File Structure

```
Experiment_17/
├── 📂  simulation/                 ← Open this folder for the browser simulation
│   ├── 🌐  index.html             ← Interactive browser simulation (open this!)
│   ├── 🎨  style.css              ← Dark glassmorphism theme
│   └── ⚡  simulation.js          ← Attack logic, terminals, animations
│
├── 🦠  dns_fake_response.pl       ← Floods resolver with TxID range 34000–34001
├── 🦠  dns_spoofing_attack.pl     ← Core spoofing: TxID range 20–22
│
├── 📄  dns_spoof_results.txt      ← Actual attack output from both Perl scripts
├── 📄  tcpdump_capture.txt        ← tcpdump packet capture showing spoofed packets
│
├── 📚  Lecture17.pdf              ← Avinash Kak lecture notes on DNS spoofing
└── 📖  README.md                  ← This file
```

---

## 5. File-by-File Breakdown

### `dns_spoofing_attack.pl`
- **Language:** Perl
- **Libraries:** `Net::DNS`, `Net::RawIP`, `strict`
- **Purpose:** Generates spoofed DNS A-record responses across a range of Transaction IDs and sends them to a victim resolver via raw UDP sockets
- **Key Logic:**
  - Iterates TxIDs from `$first_dns_id` to `$last_dns_id`
  - Builds a `Net::DNS::Packet` with `qr(1)` (response flag), sets the TxID, adds an A-record pointing to `$rougeIP`
  - Encapsulates DNS data in a `Net::RawIP` UDP packet with spoofed source IP
  - Sends `$repeat` times with `$interval` second delay
- **Usage:**
  ```bash
  sudo perl dns_spoofing_attack.pl
  ```

### `dns_fake_response.pl`
- **Language:** Perl
- **Libraries:** `Net::DNS`, `Net::RawIP`, `strict`
- **Purpose:** Similar to dns_spoofing_attack.pl but operates over a wider TxID range (34000–34001) and is designed for repeated flooding
- **Key Logic:**
  - Pre-builds all spoofed UDP packets into `@udp_packets` array
  - Sends in nested loop: `$repeats` outer × all TxIDs inner
  - `$interval = 1` for debugging, set to `0.001` for real attack
- **Usage:**
  ```bash
  sudo perl dns_fake_response.pl
  ```

---

## 6. How DNS Spoofing Works

```
+------------------------------------------------------------------+
|  Start: Attacker observes victim will query for domain X         |
|              |                                                    |
|              v                                                    |
|  Craft DNS response packets with forged header:                  |
|    - src IP = legit DNS server (spoofed via Net::RawIP)          |
|    - dst IP = victim resolver                                     |
|    - TxID   = iterate over entire 16-bit range (or subset)       |
|    - A record: domain X → rogue IP                               |
|              |                                                    |
|              v                                                    |
|  Flood victim resolver with all TxID variants simultaneously     |
|              |                                                    |
|              v                                                    |
|    [RACE CONDITION]                                               |
|    Does spoofed packet arrive before legit response?             |
|    Does TxID match resolver's outgoing query?                    |
|              |                 |                                  |
|           YES (both)          NO → retry                         |
|              |                                                    |
|              v                                                    |
|  Cache POISONED: domain X → rogue IP (TTL 86400 = 1 day)         |
|              |                                                    |
|              v                                                    |
|  All victims using this resolver go to attacker's server          |
+------------------------------------------------------------------+
```

**Why it works:** Classic DNS uses UDP — a connectionless, unauthenticated protocol. The 16-bit TxID is the ONLY validation mechanism. With no source IP verification and no cryptographic signing, anyone who can get a packet to the resolver first with the right TxID wins.

---

## 7. How the Simulation Works

```
index.html
├── Tab 1: Setup     → Step-by-step Docker commands, animated terminals
├── Tab 2: Recon     → nmap + dig probing of victim DNS resolver
├── Tab 3: Attack    → Configurable flood, TxID reel, progress meter, graph
├── Tab 4: Capture   → tcpdump simulation showing spoofed vs legit packets
└── Tab 5: Report    → Observation table, DNS theory, learning outcomes
```

---

## 8. How to Run — Real Docker Lab

> All commands below are written for **Windows PowerShell**. Open PowerShell and paste them directly.

```powershell
# 1. Create isolated network
docker network create --subnet=10.0.0.0/24 lab_net

# 2. Start victim node
docker run -it --name victim_node --network lab_net --ip 10.0.0.8 ubuntu:latest bash
# Inside victim container (bash):
DEBIAN_FRONTEND=noninteractive apt-get update -qq && apt-get install -y bind9 dnsutils tcpdump iputils-ping net-tools -qq

# 3. Start attacker node (new PowerShell window)
docker run -it --name attacker_node --network lab_net --ip 10.0.0.3 `
    --cap-add=NET_RAW --cap-add=NET_ADMIN ubuntu:latest bash
# Inside attacker container (bash):
DEBIAN_FRONTEND=noninteractive apt-get update -qq && apt-get install -y perl libnet-dns-perl libnet-rawip-perl iputils-ping -qq

# 4. Copy scripts to container (from Windows PowerShell host)
docker cp dns_spoofing_attack.pl attacker_node:/root/
docker cp dns_fake_response.pl   attacker_node:/root/

# 5. On victim: monitor DNS traffic
tcpdump -i eth0 -n udp port 53 -vv

# 6. On attacker: launch spoofing attack
cd /root
perl dns_spoofing_attack.pl

# 7. Cleanup (PowerShell)
docker stop attacker_node victim_node
docker rm   attacker_node victim_node
docker network rm lab_net
```

**Expected output from attacker terminal** (see `dns_spoof_results.txt` for full output):
```
Packet array: Net::RawIPNet::RawIP
sending out DNS response as an A response with interval set to 5 and quantity set to 1:
sending out DNS response as an A response with interval set to 5 and quantity set to 1:
```

---

## 9. How to Run — Browser Simulation

1. Open **File Explorer** and navigate to:
   `C:\Users\himan\Desktop\Network_security\Experiment_17\simulation\`
2. Double-click **`index.html`** — opens in your default browser
3. Walk through the tabs: **Setup → Recon → Attack → Packet Capture → Report**

No server, no installation, no dependencies beyond a modern browser.

---

## 9. Troubleshooting & Debugging

**Issue 1: `apt-get install` freezes forever without showing any prompts**
*   **Cause**: Ubuntu packages like `tzdata` (a dependency of `tcpdump`) will halt installation to ask you for your geographic timezone. However, if you used the `-qq` (quiet) flag, the terminal hides this question, making it look completely frozen!
*   **Solution**: We've updated the commands in Step 8 to include `DEBIAN_FRONTEND=noninteractive`. This tells Ubuntu to automatically pick the default timezone and bypass all interactive prompts.

**Issue 2: `apt-get install` freezes completely after being cancelled with Ctrl+C**
*   **Cause**: If you press `Ctrl+C` to cancel a stuck installation, the package manager (`dpkg`) gets forcefully interrupted and locks its database to prevent file corruption. Running `apt-get` again while it's in this broken state will cause it to freeze (and again, the `-qq` flag hides the lock error!).
*   **Solution**: To fix the interrupted state, kill the frozen command with `Ctrl+C` and run:
    ```bash
    dpkg --configure -a
    ```
    This clears the lock and finishes configuring the broken packages. You can then resume your installation.

---

## 10. Results and Observations

| # | Action | Tool/Command | Observed Result |
|---|--------|--------------|-----------------|
| 1 | Created Docker network | `docker network create` | ✅ lab_net (10.0.0.0/24) created |
| 2 | Installed Perl modules | `apt-get install libnet-dns-perl` | ✅ Net::DNS + Net::RawIP available |
| 3 | Scanned victim DNS port | `nmap -sU -p 53` | ✅ 53/UDP open|filtered |
| 4 | Queried victim resolver | `dig moonshine.ecn.purdue.edu` | ✅ Legit IP: 128.46.188.56 |
| 5 | Ran dns_spoofing_attack.pl | `perl dns_spoofing_attack.pl` | ✅ Spoofed packets sent for TxID 20–22 |
| 6 | Ran dns_fake_response.pl | `perl dns_fake_response.pl` | ✅ TxID 34000–34001 flooded at 1s intervals |
| 7 | Captured traffic | `tcpdump udp port 53` | ✅ Spoofed responses visible from 192.168.1.105:5353 |
| 8 | Checked resolver cache | `dig moonshine.ecn.purdue.edu` | ⚠️ Cache shows rogue IP 192.168.1.101 |
| 9 | Victim connection attempt | `curl http://moonshine...` | 🔴 Connected to rogue server — MITM achieved |

---

## 11. Learning Outcomes

- ✅ Understood how DNS resolvers cache A-records and how TTL controls cache lifetime
- ✅ Demonstrated that classic DNS uses no cryptographic authentication — only a 16-bit TxID
- ✅ Used `Net::RawIP` to craft raw UDP packets with fully spoofed source IP headers
- ✅ Used `Net::DNS` to encode proper DNS response packets including question and answer sections
- ✅ Understood the Birthday Attack probability model behind TxID flooding
- ✅ Observed the race condition between legit DNS server and attacker's flood
- ✅ Verified attack success via tcpdump packet analysis showing spoofed A-records
- ✅ Understood why the attack requires `CAP_NET_RAW` (kernel raw socket access)
- ✅ Learned how DNSSEC (RRSIG/DNSKEY records) and Kaminsky-fix (source port randomization) defend against this attack
- ✅ Isolated experiment completely within Docker — no external networks harmed

---

## 12. Disclaimer

> This experiment is conducted in a **fully isolated Docker bridge network** for educational purposes only, as part of the **Avinash Kak Network Security course at Purdue University**. No packets are transmitted to external networks. Performing DNS spoofing or cache poisoning on real networks without explicit authorization is illegal under the Computer Fraud and Abuse Act (CFAA), GDPR, and equivalent laws worldwide. All techniques demonstrated here exist solely to build defensive knowledge.
