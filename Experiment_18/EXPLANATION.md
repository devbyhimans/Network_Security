# 🎓 Beginner-Friendly Guide to Experiment 18: Firewall Rules & Linux `iptables` Packet Filtering

Welcome! This document explains **everything** happening in Experiment 18 in plain, simple English. Discover how operating system firewalls work, how `iptables` rules inspect network packets, and how stateful packet filtering protects machines from unauthorized traffic.

---

## 💡 1. The Real-World Analogy (What is Happening Here?)

Imagine your computer is a **nightclub**:

1. **Without a Firewall:**
   * The front door is wide open. Anyone off the street can walk inside, access any room, or cause trouble.

2. **With an `iptables` Firewall:**
   * A strict **Bouncer** stands at the door holding a specific **Rulebook** (`myfirewall.rules`).
   * For every person arriving at the door, the bouncer checks the rulebook top to bottom:
     * *"Are you a staff member on the internal intercom?"* (`-i lo`) $\rightarrow$ **ACCEPT** (Come in!).
     * *"Are you asking a simple ping question?"* (`-p icmp`) $\rightarrow$ **ACCEPT**.
     * *"Are you returning with a drink I ordered 2 minutes ago?"* (`--state ESTABLISHED,RELATED`) $\rightarrow$ **ACCEPT**.
     * *"Are you visiting the public web lounge on Port 80?"* (`--dport 80`) $\rightarrow$ **ACCEPT**.
     * *"Everyone else not explicitly listed in my book?"* $\rightarrow$ **REJECT** with a clear message: *"Access Prohibited!"*

---

## 🔍 2. "What Thing Is What?" (Glossary of Key Terms)

| Term | What It Means in Simple Words |
| :--- | :--- |
| **Firewall** | A network security system that monitors and controls incoming and outgoing network traffic based on predetermined security rules. |
| **`iptables`** | The standard Linux command-line utility used to configure packet filtering rules in the Linux kernel (`netfilter`). |
| **Netfilter** | The core module inside the Linux kernel that actually intercepts, inspects, and modifies network packets. |
| **Table** | A category of rules in `iptables`. The default is `filter` (used for blocking or allowing packets). |
| **Chain** | A list of rules applied at a specific point in a packet's journey: `INPUT` (incoming), `OUTPUT` (outgoing), `FORWARD` (routed through). |
| **Target (`-j`)** | The action taken when a packet matches a rule: `ACCEPT` (allow), `DROP` (silently discard), `REJECT` (deny & notify sender). |
| **Stateful Packet Inspection** | Tracking the state of active network connections (e.g. `ESTABLISHED`, `NEW`, `RELATED`) to automatically allow reply packets. |
| **Loopback (`lo`)** | The internal virtual interface (`127.0.0.1`) used by a computer to talk to itself. |
| **mDNS (Multicast DNS)** | A protocol using UDP port 5353 and address `224.0.0.251` allowing local devices (like Apple AirPlay/Printers) to find each other. |

---

## 🏗️ 3. How `iptables` Evaluates Packets

When an incoming packet arrives at the network interface, it passes through the `myfirewall.rules` chain sequentially from top to bottom until it hits a matching rule:

```text
Incoming Packet
      |
      v
+-------------------------------------------------------------+
| Check Rule 1: Is it Loopback interface (-i lo)?            |---> YES ---> ACCEPT
+-------------------------------------------------------------+
      | NO
      v
+-------------------------------------------------------------+
| Check Rule 2: Is it ICMP / Ping (-p icmp)?                 |---> YES ---> ACCEPT
+-------------------------------------------------------------+
      | NO
      v
+-------------------------------------------------------------+
| Check Rule 3: Is it VPN traffic (ESP/AH/UDP 500/TCP 443)?   |---> YES ---> ACCEPT
+-------------------------------------------------------------+
      | NO
      v
+-------------------------------------------------------------+
| Check Rule 4: Is it an ESTABLISHED or RELATED connection?   |---> YES ---> ACCEPT
+-------------------------------------------------------------+
      | NO
      v
+-------------------------------------------------------------+
| Check Rule 5: Is it targeting SSH (Port 22) or HTTP (80)?   |---> YES ---> ACCEPT
+-------------------------------------------------------------+
      | NO
      v
+-------------------------------------------------------------+
| DEFAULT REJECT: -j REJECT --reject-with icmp-host-prohibited|---> REJECT (Blocked!)
+-------------------------------------------------------------+
```

---

## ⚙️ 4. Detailed Line-by-Line Breakdown of `myfirewall.sh`

```bash
#!/bin/sh

# 1. Create a custom user-defined rule chain named 'myfirewall.rules'
iptables -t filter -N myfirewall.rules

# 2. Allow all internal self-communication on the loopback interface (lo / 127.0.0.1)
iptables -A myfirewall.rules -p all -i lo -j ACCEPT

# 3. Allow all ICMP packets (ping requests & network diagnostics)
iptables -A myfirewall.rules -p icmp --icmp-type any -j ACCEPT

# 4. Allow VPN traffic protocols:
# Protocol 50 (ESP) & Protocol 51 (AH) for IPsec encryption/authentication
iptables -A myfirewall.rules -p 50 -j ACCEPT
iptables -A myfirewall.rules -p 51 -j ACCEPT
# UDP port 500 for IKE (Internet Key Exchange) & UDP 10000 for IPsec NAT-traversal
iptables -A myfirewall.rules -p udp --dport 500 -j ACCEPT
iptables -A myfirewall.rules -p udp --dport 10000 -j ACCEPT

# 5. Allow TCP port 443 (Used for HTTPS secure web browsing and SSL VPNs)
iptables -A myfirewall.rules -p tcp --dport 443 -j ACCEPT

# 6. Allow Multicast DNS (mDNS on UDP port 5353 to multicast address 224.0.0.251)
iptables -A myfirewall.rules -p udp --dport 5353 -d 224.0.0.251 -j ACCEPT

# 7. Allow Internet Printing Protocol (IPP on UDP port 631)
iptables -A myfirewall.rules -p udp -m udp --dport 631 -j ACCEPT

# 8. Stateful Inspection: Automatically ACCEPT replies to connections WE initiated!
iptables -A myfirewall.rules -p all -m state --state ESTABLISHED,RELATED -j ACCEPT

# 9. Allow incoming SSH remote administration requests (TCP port 22)
iptables -A myfirewall.rules -p tcp --destination-port 22 -j ACCEPT

# 10. Allow incoming Apache HTTP web server requests (TCP port 80)
iptables -A myfirewall.rules -p tcp --destination-port 80 -j ACCEPT

# 11. Catch-All Rule: REJECT any packet that did not match the rules above
iptables -A myfirewall.rules -p all -j REJECT --reject-with icmp-host-prohibited

# 12. Insert the custom chain into the kernel's INPUT and FORWARD chains
iptables -I INPUT -j myfirewall.rules
iptables -I FORWARD -j myfirewall.rules
```

---

## 💡 5. Why Is "Stateful Inspection" So Important?

Without stateful inspection (`-m state --state ESTABLISHED,RELATED`):
* If you open a web browser and visit `https://google.com`, your computer sends an outbound request.
* When Google sends back the webpage content, the firewall would **block Google's reply** unless you opened every random high port on your computer!

With stateful inspection:
* Netfilter remembers: *"Ah! Computer `10.0.0.3` just opened a connection to Google on port 443."*
* When Google's reply arrives, its state is marked **`ESTABLISHED`**, so the firewall automatically lets it through!

---

## 📊 6. Expected Results & Verification Commands

| Action | Command | Expected Result |
| :--- | :--- | :--- |
| **View Active Rules** | `iptables -L -v -n` | Displays all active chains, packet counters, and matching parameters. |
| **Test Web Access (80)**| `curl http://10.0.0.8` | ✅ Connection Succeeded (Allowed by Rule 10). |
| **Test HTTPS (443)** | `curl https://10.0.0.8` | ✅ Connection Succeeded (Allowed by Rule 5). |
| **Test Blocked Port** | `nc -v 10.0.0.8 9000` | ❌ Connection Refused: `icmp-host-prohibited` returned (Rejected by Rule 11). |

---

## 🛡️ 7. Key Differences: `DROP` vs `REJECT`

| Target | What Happens to the Sender | Best Used When |
| :--- | :--- | :--- |
| **`DROP`** | Packet is silently thrown in the trash. Sender gets **no response** and times out. | Public Internet firewalls (hides computer existence from attackers). |
| **`REJECT`** | Packet is blocked, but an `ICMP Destination Unreachable` message is sent back immediately. | Internal corporate networks (faster error feedback for legitimate users). |

---

## 🌟 Summary Checklist
* ✅ `iptables` filters network traffic using **tables**, **chains**, and **rules**.
* ✅ Rules are checked **sequentially** from top to bottom until a match occurs.
* ✅ **Stateful filtering** (`ESTABLISHED,RELATED`) makes firewalls smart by allowing replies to outbound connections.
* ✅ End every restrictive firewall with a final default `DROP` or `REJECT` rule.
