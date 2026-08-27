<div align="center">

```text
██╗    ██╗███████╗██████╗ 
██║    ██║██╔════╝██╔══██╗
██║ █╗ ██║█████╗  ██████╔╝
██║███╗██║██╔══╝  ██╔══██╗
╚███╔███╔╝███████╗██████╔╝
 ╚══╝╚══╝ ╚══════╝╚═════╝ 
```

# Experiment 27 — Slow HTTP DoS, SQL Injection & PHP File Upload

![Web](https://img.shields.io/badge/Stack-LAMP-E23237?style=flat-square)
![Docker](https://img.shields.io/badge/Docker-Containerized-2496ED?style=flat-square&logo=docker)
![Tool](https://img.shields.io/badge/Tool-tcpdump-purple?style=flat-square)
![Status](https://img.shields.io/badge/For-Educational%20Use%20Only-red?style=flat-square)

> **Demonstrates three distinct web application attack techniques: exhausting an Apache server's connections (Slowloris), bypassing database authentication via unparameterized PDO queries, and uploading a malicious PHP webshell.**

</div>

---

## 📑 Table of Contents

1. [What This Experiment Is About](#1-what-this-experiment-is-about)
2. [Core Concepts](#2-core-concepts)
3. [Lab Architecture](#3-lab-architecture)
4. [File Structure](#4-file-structure)
5. [File-by-File Breakdown](#5-file-by-file-breakdown)
6. [How the Attacks Work](#6-how-the-attacks-work)
7. [How the Simulation Works](#7-how-the-simulation-works)
8. [How to Run — Real Docker Lab](#8-how-to-run--real-docker-lab)
9. [How to Run — Browser Simulation](#9-how-to-run--browser-simulation)
10. [Troubleshooting & Debugging](#10-troubleshooting--debugging)
11. [Results and Observations](#11-results-and-observations)
12. [Learning Outcomes](#12-learning-outcomes)
13. [Disclaimer](#13-disclaimer)

---

## 1. What This Experiment Is About

This lab explores common OWASP vulnerabilities against a typical LAMP stack (Linux, Apache, MySQL, PHP). 

| Phase | Technique | Tool Used |
|-------|-----------|-----------|
| Attack 1 | Slow HTTP DoS (Slowloris) | Python Sockets |
| Attack 2 | SQL Injection (Auth Bypass) | Browser/Curl |
| Attack 3 | PHP File Upload (Webshell) | HTTP POST |

---

## 2. Core Concepts

### 2.1 Slow HTTP DoS
Exploits the HTTP/1.1 protocol by opening multiple connections and sending incomplete requests (missing the CRLF terminator). Apache waits indefinitely, exhausting its `MaxRequestWorkers` pool and denying service to legitimate users.

### 2.2 SQL Injection via PDO
When user input (e.g., `$_GET["user"]`) is passed directly into a database query string without parameterization, attackers can inject SQL operators (like `' OR '1'='1`) to manipulate the query logic, bypassing authentication or extracting unauthorized data.

### 2.3 PHP Webshell Upload
A vulnerability where an application fails to properly validate the MIME type and extension of an uploaded file. If an attacker uploads a file containing a PHP execution block (`<?php passthru(...); ?>`) into a web-accessible directory, they achieve remote command execution (RCE).

---

## 3. Lab Architecture

```text
+------------------------------------------------------------------+
|           Docker Bridge Network: lab_net (10.0.0.0/24)           |
|                                                                  |
|  +-----------------------+   HTTP Port 80  +--------------------+ |
|  |   attacker_node       |                 |   victim_node      | |
|  |   10.0.0.3            |                 |   10.0.0.8         | |
|  |                       |                 |                    | |
|  | ┌─────────────────┐   |                 | ┌────────────────┐ | |
|  | │TestHTTPServer   │──── SLOW HTTP ─────▶│ Apache2 :80    │ | |
|  | │NoCRLF.py        │                     │ PHP 8.1        │ | |
|  | │RepeatedAttack.sh│                     │ MySQL 8.0      │ | |
|  | └─────────────────┘   |                 │                │ | |
|  |                       |                 │ /var/www/html/ │ | |
|  | SQL Injection via URL──── HTTP GET ─────▶│ Retrieve*.php  │ | |
|  |                       |                 │ uploadfile.php │ | |
|  | PHP Upload via POST───── HTTP POST ─────▶│ upload/        │ | |
|  |                       |                 └────────────────┘ | |
|  +-----------------------+                 +--------------------+ |
+------------------------------------------------------------------+
```

---

## 4. File Structure

```text
Experiment_27/
│
├── 📂  code/                       ← Scripts and PHP files
│   ├── TestHTTPServerWithNoCRLF.py ← Slow HTTP request generator
│   ├── RepeatedAttack.sh           ← Spawns multiple slow requests
│   ├── CheckNetstat.sh             ← Monitors victim TCP connections
│   ├── RetrieveFromMySQL.php       ← Vulnerable SQLi target
│   ├── uploadfile.php              ← Vulnerable file upload target
│   └── UploadYourWebPage.html      ← UI for the file upload
│
├── 📂  simulation/                 ← Interactive browser simulation folder
│   ├── 🌐  index.html             ← Interactive browser simulation (open this!)
│   ├── 🎨  style.css              ← Dark glassmorphism theme
│   └── ⚙️   simulation.js          ← Simulation logic engine
│
├── 📚  Lecture27.pdf               ← Avinash Kak lecture notes
├── 📖  EXPLANATION.md              ← Detailed beginner-friendly explanation
└── 📖  README.md                   ← This file
```

---

## 5. File-by-File Breakdown

### `RepeatedAttack.sh`
- **Language**: Bash
- **Purpose**: Spawns multiple instances of `TestHTTPServerWithNoCRLF.py` in the background to flood the victim server's connection pool.

### `RetrieveFromMySQL.php`
- **Language**: PHP
- **Purpose**: Connects to `Manager_db` using the PDO constructor. Dangerously uses `$_GET["user"]` and `$_GET["password"]` directly, making it highly vulnerable to SQL injection.

### `uploadfile.php`
- **Language**: PHP
- **Purpose**: Handles file uploads. Fails to check file contents securely, prepending a malicious PHP webshell header before writing the user's uploaded file to disk.

---

## 6. How the Attacks Work

**Slow HTTP:** The Python script opens a socket, sends `GET / HTTP/1.1\r\nHost: ...\r\n` but deliberately omits the final `\r\n`. It sleeps for 200s. Apache keeps the connection thread occupied.

**SQL Injection:** Passing `?user=root&password=' OR '1'='1` tricks MySQL's authentication, evaluating to true for all rows and dumping the database.

**PHP Upload:** The server writes `<?php passthru(...); ?>` to `mypage.php`. When the attacker navigates to `mypage.php`, Apache interprets it as PHP, executing the injected shell commands.

---

## 7. How the Simulation Works

```text
index.html
├── Tab 1: Setup     → Creates Docker LAMP stack (Apache, PHP, MySQL)
├── Tab 2: Slow DoS  → Animates the Apache connection pool filling up
├── Tab 3: SQL/PHP   → Demonstrates SQLi payload options and PHP webshell
├── Tab 4: Capture   → Live tcpdump log showing incomplete headers and webshell GETs
└── Tab 5: Report    → Observation table and learning outcomes
```

---

## 8. How to Run — Real Docker Lab

> All commands below are written for **Windows PowerShell**.

```powershell
# 1. Create isolated network
docker network create --subnet=10.0.0.0/24 lab_net

# 2. Launch victim container
docker run -it -d --name victim_node --network lab_net --ip 10.0.0.8 ubuntu:latest bash

# 3. Inside Victim: Install LAMP stack
docker exec -it victim_node bash -c "apt-get update && apt-get install -y apache2 php libapache2-mod-php php-mysql mysql-server net-tools && service apache2 start && service mysql start"

# 4. Launch attacker container
docker run -it -d --name attacker_node --network lab_net --ip 10.0.0.3 ubuntu:latest bash
docker exec -it attacker_node bash -c "apt-get update && apt-get install -y python3 curl"

# 5. Copy files
docker cp code/RetrieveFromMySQL.php victim_node:/var/www/html/
docker cp code/uploadfile.php victim_node:/var/www/html/
docker cp code/TestHTTPServerWithNoCRLF.py attacker_node:/root/
docker cp code/RepeatedAttack.sh attacker_node:/root/

# 6. Setup MySQL Database on Victim
docker exec -it victim_node bash -c "mysql -e \"CREATE DATABASE Manager_db; USE Manager_db; CREATE TABLE operators (operator_name VARCHAR(50)); INSERT INTO operators VALUES ('Alice'); CREATE VIEW Operator_view AS SELECT * FROM operators;\""

# 7. Run SQL Injection (From Attacker)
docker exec -it attacker_node curl "http://10.0.0.8/RetrieveFromMySQL.php?user=root&password=%27%20OR%20%271%27%3D%271"

# 8. Run Slow DoS (From Attacker)
docker exec -it attacker_node bash -c "cd /root && chmod +x RepeatedAttack.sh && ./RepeatedAttack.sh"

# 9. Full cleanup
docker stop attacker_node victim_node
docker rm attacker_node victim_node
docker network rm lab_net
```

---

## 9. How to Run — Browser Simulation

1. Open **File Explorer** and navigate to:
   `C:\Users\himan\Desktop\Network_security\Experiment_27\simulation\`
2. Double-click **`index.html`** — opens in your default browser
3. Walk through the tabs: **Setup → Slow HTTP DoS → SQL Injection → Packet Capture → Report**

No server, no installation, no dependencies beyond a modern browser.

---

## 10. Troubleshooting & Debugging

**Issue: PDO Connection Refused**
- **Cause**: MySQL daemon is not running on the victim node.
- **Solution**: Execute `service mysql start` inside the `victim_node` container.

**Issue: Server returns 503 instead of a page**
- **Cause**: The Slow HTTP DoS attack successfully exhausted the connection pool.
- **Solution**: Kill the attacker script and restart Apache (`service apache2 restart`).

---

## 11. Results and Observations

| # | Action | Tool/Command | Observed Result |
|---|--------|--------------|-----------------|
| 1 | Single Slow Request | `python3 TestHTTPServerWithNoCRLF.py` | ⚠ Connection stays ESTABLISHED for 200s |
| 2 | Flood Attack | `./RepeatedAttack.sh` | ❌ Server pool exhausted — DoS achieved |
| 3 | Normal SQL | `?user=alice&password=secret` | ✅ Alice's row returned |
| 4 | SQL Injection | `?user=root&password=' OR '1'='1` | ❌ ALL rows returned (auth bypassed) |
| 5 | PHP Upload | `POST /uploadfile.php` | ❌ Webshell deployed and executed via `passthru()` |

---

## 12. Learning Outcomes

- ✅ Exploited HTTP/1.1 protocol patience to cause a connection-exhaustion DoS.
- ✅ Bypassed database authentication using raw unparameterized SQL queries in PHP.
- ✅ Deployed a webshell backdoor using an insecure file upload vulnerability.
- ✅ Implemented countermeasures: `mod_reqtimeout` for Apache, PDO Prepared Statements for SQL.
- ✅ Analyzed `netstat` output to monitor active and exhausted TCP connections.

---

## 13. Disclaimer

> This experiment is conducted in a **fully isolated Docker bridge network** for educational purposes only, as part of the **Avinash Kak Network Security course at Purdue University**. Do not use these techniques against systems you do not own.
