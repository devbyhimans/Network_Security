# 🎓 Beginner-Friendly Guide to Experiment 19: SOCKS Proxying & Transparent Application Tunneling

Welcome! This document explains **everything** happening in Experiment 19 in plain, simple English. Discover how SOCKS proxies work at Layer 5, how Dante acts as a proxy daemon, and how `socksify` uses `LD_PRELOAD` to transparently tunnel applications without changing a single line of code!

---

## 💡 1. The Real-World Analogy (What is Happening Here?)

Imagine you want to send a secret letter to a store named **Server Port 9000**, but you don't want to contact them directly:

1. **Direct Connection (No Proxy):**
   * You write a letter, put your return address (`10.0.0.3`) on the envelope, and mail it straight to **Server Port 9000** (`10.0.0.8:9000`).
   * The server sees your IP address directly on every packet.

2. **SOCKS Proxy Tunnel Connection (`socksify` + Dante):**
   * Instead of sending the letter yourself, you hire a trusted **Courier Service** named **Dante Proxy** (`10.0.0.8:1080`).
   * You put your letter inside an outer envelope addressed to **Dante Proxy at Port 1080**. Inside, you attach a small note: *"Please forward the enclosed letter to Server Port 9000."*
   * Dante Proxy opens the outer envelope, connects to Server Port 9000 on your behalf, delivers your message, gets the reply, and brings it back to you.
   * **The Magic of `socksify` (`LD_PRELOAD`):** Your Python program (`DemoExptClient.py`) doesn't even know a courier is being used! `socksify` automatically wraps every letter in the courier's outer envelope behind the scenes!

---

## 🔍 2. "What Thing Is What?" (Glossary of Key Terms)

| Term | What It Means in Simple Words |
| :--- | :--- |
| **Proxy Server** | An intermediate server that acts as a gateway between a client and another target server. |
| **SOCKS Protocol** | "Socket Secure" — an IETF standard protocol (SOCKS4 / SOCKS5) operating at Layer 5 (Session Layer). |
| **Layer 5 (Session Layer)** | A network layer that sits above TCP/UDP (Layer 4) and below Application protocols (Layer 7). SOCKS is **protocol-agnostic** — it works for HTTP, FTP, custom sockets, SSH, etc.! |
| **`danted`** | The Dante SOCKS proxy server daemon that runs on a host and listens for proxy requests (default port 1080). |
| **`socksify`** | A client utility from `dante-client` that forces standard Linux programs to route their network traffic through a SOCKS proxy. |
| **`LD_PRELOAD`** | A Linux environment trick that forces the operating system to load custom dynamic libraries before standard libraries, allowing `socksify` to intercept `connect()` and `send()` calls. |
| **SOCKS5 Handshake** | The negotiation sequence between client and proxy: Greeting $\rightarrow$ Method Selection $\rightarrow$ Connect Request $\rightarrow$ Tunnel Active. |
| **`DemoExptServer.py`** | A custom Python TCP server script listening on port 9000 providing an interactive shell (`ls`, `pwd`, `date`). |
| **`DemoExptClient.py`** | A custom Python TCP client script that connects to a host/port and streams user input back and forth. |

---

## 🏗️ 3. Lab Architecture & Communication Flow

```text
+--------------------------------------------------------------------+
|                     HOST MACHINE (Windows/Linux)                   |
|  +--------------------------------------------------------------+  |
|  |           Docker Bridge Network: lab_net (10.0.0.0/24)       |  |
|  |                                                              |  |
|  |   +-----------------+         +---------------------+        |  |
|  |   |  attacker_node  |         |     victim_node     |        |  |
|  |   |  (Client)       |         |  (Proxy & Server)   |        |  |
|  |   |  IP: 10.0.0.3   |========>|  IP: 10.0.0.8       |        |  |
|  |   |  socksify python| SOCKS5  |  danted :1080       |        |  |
|  |   |  DemoExptClient | Tunnel  |  DemoExptServer:9000|        |  |
|  |   +-----------------+         +---------------------+        |  |
|  +--------------------------------------------------------------+  |
+--------------------------------------------------------------------+
```

---

## ⚙️ 4. SOCKS5 Handshake & Proxification Flow

When you execute:
```bash
export SOCKS_SERVER=10.0.0.8:1080
socksify python3 DemoExptClient.py 10.0.0.8 9000
```

Here is the exact packet sequence under the hood:

```text
Client (10.0.0.3)                Dante Proxy (10.0.0.8:1080)        Target Server (10.0.0.8:9000)
   |                                            |                                     |
   |--- 1. TCP SYN to 1080 -------------------->|                                     |
   |<-- 2. TCP SYN-ACK from 1080 ---------------|                                     |
   |--- 3. TCP ACK (TCP Connected to 1080) ---->|                                     |
   |                                            |                                     |
   |--- 4. SOCKS5 Greeting (VER=5, AUTH=NONE)-->|                                     |
   |<-- 5. SOCKS5 Choice (VER=5, NO_AUTH) ------|                                     |
   |                                            |                                     |
   |--- 6. SOCKS5 CONNECT (Req: 10.0.0.8:9000)->|                                     |
   |                                            |--- 7. TCP SYN to 9000 ------------->|
   |                                            |<-- 8. TCP SYN-ACK from 9000 --------|
   |<-- 9. SOCKS5 Reply (SUCCESS) --------------|                                     |
   |                                            |                                     |
   |======= 10. TUNNEL ACTIVE: All data ("ls", "date") wrapped in SOCKS payload ===== |
   |------------------------------------------->|------------------------------------>|
```

---

## 💻 5. Code Breakdown of `DemoExptClient.py` & `DemoExptServer.py`

### `DemoExptServer.py` (The Python TCP App Server)
```python
server_sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
server_sock.bind(('', 9000)) # Listen on port 9000
server_sock.listen(5)

while True:
    (client_sock, address) = server_sock.accept()
    client_sock.send(b"Welcome to DemoExptServer.py; type help for command list.\n")
    
    while True:
        client_line = receive_line(client_sock)
        if client_line == 'date':
            client_sock.send(time.ctime().encode())
        elif 'ls' in client_line:
            output = subprocess.getoutput("ls -al")
            client_sock.send(output.encode())
        elif client_line == 'quit':
            break
    client_sock.close()
```

### `DemoExptClient.py` (The Unmodified Python Client)
```python
host, port = sys.argv[1], int(sys.argv[2]) # Passed 10.0.0.8 and 9000

sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
sock.connect((host, port)) # Called directly!

child_pid = os.fork()
if child_pid == 0:
    # Child process: Reads user input and sends to socket
    while True:
        line = sys.stdin.readline()
        sock.send(line.encode())
else:
    # Parent process: Receives bytes from socket and prints to stdout
    while True:
        byte = sock.recv(1)
        sys.stdout.write(byte.decode())
```

---

## 🛠️ 6. Dante Server Config Breakdown (`etc_danted.conf`)

```text
# Log debug and error output to stderr
logoutput: stderr

# Listen for incoming client proxy requests on port 1080
internal: 127.0.0.1 port = 1080

# Use network interface 'eth0' for outgoing connections to targets
external: eth0

# Allow authentication method 'none' or 'username'
method: username none
clientmethod: none

# Client Access Rule: Allow connections coming from subnets 192.168.1.0/24 and 127.0.0.0/8
client pass {
    from: 127.0.0.0/8 port 1-65535 to: 0.0.0.0/0
}

# Proxy Pass Rule: Allow client traffic to connect to any destination TCP/UDP port
pass {
    from: 127.0.0.0/8 to: 0.0.0.0/0
    protocol: tcp udp
}
```

---

## 📊 7. Expected Results & Verification

| Action | Command | What You Observe |
| :--- | :--- | :--- |
| **Start Proxy** | `danted -D` | Proxy daemon starts in foreground, listening on port 1080. |
| **Start Server** | `python3 DemoExptServer.py` | Server outputs `[Server DemoExptServer.py accepting clients]` on port 9000. |
| **Run Socksified Client** | `export SOCKS_SERVER=10.0.0.8:1080`<br>`socksify python3 DemoExptClient.py 10.0.0.8 9000` | Client connects through proxy and displays server welcome banner. Typing `ls` or `date` returns remote server output! |
| **Packet Capture** | `tcpdump -i eth0 host 10.0.0.3` | **100% of client traffic goes to port 1080!** No packets are sent directly from client to port 9000. |

---

## 🌟 Summary Checklist
* ✅ **SOCKS** is a Layer 5 protocol that relays TCP/UDP streams for any application protocol.
* ✅ **`danted`** is the proxy server that accepts requests on port 1080 and connects to destination servers on the client's behalf.
* ✅ **`socksify`** uses `LD_PRELOAD` to intercept standard system socket calls (`connect()`) and route traffic through SOCKS seamlessly.
* ✅ **Zero Code Modification** is needed in application source code to proxy its network traffic!
