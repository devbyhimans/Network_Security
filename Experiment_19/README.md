<div align="center">

```text
███████╗ ██████╗ ██████╗ ██╗  ██╗███████╗    ██████╗ ██████╗  ██████╗ ██╗  ██╗██╗   ██╗
██╔════╝██╔═══██╗██╔════╝██║ ██╔╝██╔════╝    ██╔══██╗██╔══██╗██╔═══██╗╚██╗██╔╝╚██╗ ██╔╝
███████╗██║   ██║██║     █████═╝ ███████╗    ██████╔╝██████╔╝██║   ██║ ╚███╔╝  ╚████╔╝ 
╚════██║██║   ██║██║     ██╔═██╗ ╚════██║    ██╔═══╝ ██╔══██╗██║   ██║ ██╔██╗   ╚██╔╝  
███████║╚██████╔╝╚██████╗██║  ██╗███████║    ██║     ██║  ██║╚██████╔╝██╔╝ ██╗   ██║   
╚══════╝ ╚═════╝  ╚═════╝╚═╝  ╚═╝╚══════╝    ╚══════╝╚═╝  ╚═╝ ╚═════╝ ╚═╝  ╚═╝   ╚═╝   
```

# Experiment 19 — SOCKS Proxy Client-Server

![Python](https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=python&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Containerized-2496ED?style=flat-square&logo=docker&logoColor=white)
![Dante](https://img.shields.io/badge/Tool-Dante%20SOCKS%20Proxy-orange?style=flat-square)
![Status](https://img.shields.io/badge/For-Educational%20Use%20Only-red?style=flat-square)

> **Demonstrating Layer 5 session proxying by transparently tunneling a custom Python client-server application through a Dante SOCKS proxy using `socksify` and `LD_PRELOAD`.**

</div>

---

## 2. Table of Contents
1. [Title Block](#network-security-lab-socks-proxy-client-server)
2. [Table of Contents](#2-table-of-contents)
3. [What This Experiment Is About](#3-what-this-experiment-is-about)
4. [Core Concepts](#4-core-concepts)
5. [Lab Architecture](#5-lab-architecture)
6. [File Structure](#6-file-structure)
7. [File-by-File Breakdown](#7-file-by-file-breakdown)
8. [How SOCKS Proxying Works](#8-how-socks-proxying-works)
9. [How the Simulation Works](#9-how-the-simulation-works)
10. [How to Run — Real Docker Lab](#10-how-to-run--real-docker-lab)
11. [How to Run — Browser Simulation](#11-how-to-run--browser-simulation)
12. [Results and Observations](#12-results-and-observations)
13. [Learning Outcomes](#13-learning-outcomes)
14. [Disclaimer](#14-disclaimer)

## 3. What This Experiment Is About

This experiment demonstrates how to set up and configure a SOCKS proxy (Dante) and route application-specific traffic through it. We utilize a custom Python client-server application and force the client to communicate with the server entirely through the SOCKS tunnel, abstracting the network topology from the client's perspective.

| Phase | Technique | Tool Used |
|-------|-----------|-----------|
| Proxy Setup | SOCKS Proxy Configuration | `danted`, `dante-client` |
| Server Init | TCP Socket Server | `DemoExptServer.py` |
| Client Connect | Application Proxification | `socksify`, `DemoExptClient.py` |

## 4. Core Concepts

### The SOCKS Protocol
SOCKS (Socket Secure) is an Internet protocol that exchanges network packets between a client and server through a proxy server. SOCKS5 provides authentication and supports both TCP and UDP. It operates at Layer 5 (Session Layer) of the OSI model, which means it doesn't need to understand the application layer protocols (like HTTP, FTP, or our custom Python protocol), unlike an HTTP proxy.

### Proxification
Standard applications like our `DemoExptClient.py` use standard operating system socket calls (`connect`, `send`, `recv`). To route them through a SOCKS proxy without modifying the code, we use tools like `socksify` or `tsocks`, which intercept these system calls using `LD_PRELOAD` and redirect the connection through the SOCKS proxy.

### SOCKS Handshake
```text
Client                       SOCKS Proxy                    Target Server
  |---- SOCKS5 Greeting ---->|                                  |
  |<--- SOCKS5 Choice -------|                                  |
  |---- SOCKS5 Connect Req ->|                                  |
  |                          |----- TCP SYN ------------------->|
  |                          |<---- TCP SYN-ACK ----------------|
  |<--- SOCKS5 Reply --------|                                  |
  |---- Application Data --->|==== Tunnel ====> Application Data|
```

## 5. Lab Architecture

```text
+------------------------------------------------------------------+
|                     HOST MACHINE (Windows/Linux)                 |
|  +--------------------------------------------------------------+|
|  |           Docker Bridge Network: lab_net (10.0.0.0/24)       ||
|  |                                                              ||
|  |   +-----------------+         +---------------------+       ||
|  |   |  attacker_node  |         |     victim_node     |       ||
|  |   |  (Client)       |         |  (Server & Proxy)   |       ||
|  |   |  IP: 10.0.0.3   |========>|  IP: 10.0.0.8       |       ||
|  |   |  socksify python| SOCKS5  |  danted :1080       |       ||
|  |   |                 | Tunnel  |  DemoExptServer:9000|       ||
|  |   +-----------------+         +---------------------+       ||
|  +--------------------------------------------------------------+|
+------------------------------------------------------------------+
```

## 6. File Structure

```text
Experiment_19/
├── 📄 DemoExptClient.py     # Python client script using sockets
├── 📄 DemoExptServer.py     # Python server script listening on port 9000
├── 📄 etc_dante.conf        # Configuration for dante client
├── 📄 etc_danted.conf       # Configuration for danted proxy server
├── 📄 Lecture19.pdf         # Course lecture slides
├── 📁 simulation/           # Interactive browser simulation
│   ├── 📄 index.html
│   ├── 📄 style.css
│   └── 📄 simulation.js
└── 📄 README.md             # This documentation
```

## 7. File-by-File Breakdown

### `DemoExptServer.py`
- **Language**: Python
- **Purpose**: A multi-threaded TCP server that listens for incoming connections and provides an interactive command shell (`ls`, `pwd`, `date`, `whoami`).
- **Key Code**:
  ```python
  server_sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
  server_sock.bind( ('', 9000) )
  server_sock.listen(5)
  (client_sock, address) = server_sock.accept()
  ```

### `DemoExptClient.py`
- **Language**: Python
- **Purpose**: Connects to a target host and port, forks a process to handle concurrent reading from and writing to the socket.
- **Key Code**:
  ```python
  sock = socket.socket( socket.AF_INET, socket.SOCK_STREAM )
  sock.connect( (host, port) )
  ```

### `etc_danted.conf`
- **Language**: Dante Configuration
- **Purpose**: Defines the SOCKS proxy server daemon settings, including internal/external interfaces, permitted methods, and access control lists (pass/block rules).
- **Key Code**:
  ```text
  internal: 127.0.0.1 port = 1080
  client pass { from: 127.0.0.0/8 port 1-65535 to: 0.0.0.0/0 }
  ```

### `etc_dante.conf`
- **Language**: Dante Configuration
- **Purpose**: Configuration for Dante clients mapping out routes for SOCKSification.

## 8. How SOCKS Proxying Works

```text
+----------------------------------------------+
|  User runs: socksify python client.py        |
|             |                                |
|             v                                |
|  OS intercepts socket() and connect() calls  |
|             |                                |
|             v                                |
|  Client connects to SOCKS Proxy (10.0.0.8)   |
|    +---------------------------------+       |
|    |  SOCKS Handshake (Auth)         |       |
|    |  Proxy asks: "Where to?"        |       |
|    |  Client: "To 10.0.0.8:9000"     |       |
|    +---------------------------------+       |
|             |                                |
|             v                                |
|  Proxy opens connection to final destination |
|  and relays all data bidirectionally.        |
+----------------------------------------------+
```

## 9. How the Simulation Works

```text
[ Setup ] -----> [ Recon ] -----> [ Attack ] -----> [ Capture ] -----> [ Report ]
   |                |                 |                 |                  |
 Creates        Pings victim     Starts SOCKS      Views tcpdump      Summarizes
 Docker         to test link     & runs client     packet log         results
 networks       (animation)      via proxy                            and learning
```

## 10. How to Run — Real Docker Lab

### Step 1: Create the Lab Network
```bash
docker network create --subnet=10.0.0.0/24 lab_net
```
Expected output: Network ID hash.

### Step 2: Start Victim/Server Node
```bash
docker run -it --name victim_node --network lab_net --ip 10.0.0.8 ubuntu:latest bash
# Inside victim container:
apt update && apt install -y dante-server python3
cp etc_danted.conf /etc/danted.conf
danted -D
python3 DemoExptServer.py
```
Expected output: `[Server DemoExptServer.py accepting clients]`

### Step 3: Start Attacker/Client Node
```bash
docker run -it --name attacker_node --network lab_net --ip 10.0.0.3 --cap-add=NET_RAW --cap-add=NET_ADMIN ubuntu:latest bash
# Inside attacker container:
apt update && apt install -y dante-client python3
export SOCKS_SERVER=10.0.0.8:1080
socksify python3 DemoExptClient.py 10.0.0.8 9000
```
Expected output: Interactive `Command?` prompt from the server.

## 11. How to Run — Browser Simulation
1. Open File Explorer in Windows.
2. Navigate to the `Experiment_19\simulation` folder.
3. Double-click on `index.html` to open the interactive simulation in your web browser.

## 12. Results and Observations

| Action | Tool/Command | Observed Result |
|--------|--------------|-----------------|
| Network Isolation | `docker network create` | ✅ Successful 10.0.0.0/24 bridge |
| Start Proxy | `danted -D` | ✅ Proxy running on port 1080 |
| Run Server | `python3 DemoExptServer.py` | ✅ Listening on port 9000 |
| Client Connection | `socksify python3 ...` | ✅ Seamless transparent tunneling to server |
| Command Execution | `ls`, `pwd` | ✅ Accurate remote execution returned |

## 13. Learning Outcomes

- ✅ Understand the difference between Application Layer proxies (HTTP) and Session Layer proxies (SOCKS).
- ✅ Learn how to transparently route an application's traffic without modifying its source code using `socksify`.
- ✅ Configure access control lists in Dante (`danted.conf`) to permit or block specific subnets.
- ✅ Observe the SOCKS handshake mechanism prior to application data transfer.
- ✅ Implement basic Python socket programming for client-server architecture.
- ✅ Utilize Docker custom bridge networks for isolated topology emulation.
- ✅ Understand `LD_PRELOAD` conceptually as the mechanism for intercepting library calls.

## 14. Disclaimer
> [!CAUTION]
> **Educational Use Only**
> This experiment and its accompanying files are designed strictly for educational purposes within the controlled environment of a private Docker network. Do not configure open proxies on public networks or bypass organizational policies using proxy software.
