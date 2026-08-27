<div align="center">

```text
███████╗██╗  ██╗██████╗ ██╗      ██████╗ ██╗████████╗
██╔════╝╚██╗██╔╝██╔══██╗██║     ██╔═══██╗██║╚══██╔══╝
█████╗   ╚███╔╝ ██████╔╝██║     ██║   ██║██║   ██║   
██╔══╝   ██╔██╗ ██╔═══╝ ██║     ██║   ██║██║   ██║   
███████╗██╔╝ ██╗██║     ███████╗╚██████╔╝██║   ██║   
╚══════╝╚═╝  ╚═╝╚═╝     ╚══════╝ ╚═════╝ ╚═╝   ╚═╝   
```

# Experiment 21 — Stack Buffer Overflow & Shellcode Injection

![C Language](https://img.shields.io/badge/Language-C-00599C?style=flat-square&logo=c)
![Docker](https://img.shields.io/badge/Docker-Containerized-2496ED?style=flat-square&logo=docker)
![Tool](https://img.shields.io/badge/Tool-GDB-purple?style=flat-square)
![Status](https://img.shields.io/badge/For-Educational%20Use%20Only-red?style=flat-square)

> **Demonstrates stack-based buffer overflow attacks on x86 Linux binaries compiled without modern stack protections. Shows how malicious input can overflow a local buffer, corrupt the saved return address, and redirect execution to arbitrary shellcode.**

</div>

---

## 📑 Table of Contents

1. [What This Experiment Is About](#1-what-this-experiment-is-about)
2. [Core Concepts](#2-core-concepts)
3. [Lab Architecture](#3-lab-architecture)
4. [File Structure](#4-file-structure)
5. [File-by-File Breakdown](#5-file-by-file-breakdown)
6. [How the Exploit Works](#6-how-the-exploit-works)
7. [How the Simulation Works](#7-how-the-simulation-works)
8. [How to Run — Real Docker Lab](#8-how-to-run--real-docker-lab)
9. [How to Run — Browser Simulation](#9-how-to-run--browser-simulation)
10. [Troubleshooting & Debugging](#10-troubleshooting--debugging)
11. [Results and Observations](#11-results-and-observations)
12. [Learning Outcomes](#12-learning-outcomes)
13. [Disclaimer](#13-disclaimer)

---

## 1. What This Experiment Is About

This lab explores a classic software vulnerability: the stack-based buffer overflow (popularized by Aleph One's paper "Smashing the Stack For Fun And Profit"). By crafting malicious inputs, we overflow a buffer, overwrite control data (the saved instruction pointer), and redirect program execution to our own shellcode.

| Phase | Technique | Tool Used |
|-------|-----------|-----------|
| Reconnaissance | Stack Analysis | `gdb` |
| Exploitation | Buffer Overflow, NOP sleds | Custom C exploits |

---

## 2. Core Concepts

### 2.1 The Stack
On x86, the call stack grows downward (toward lower addresses). When a function is called, the CPU pushes the return address (saved EIP) and the caller's frame pointer (saved EBP) onto the stack *above* the local variables.

### 2.2 Buffer Overflow
A buffer overflow occurs when a program writes more data to a buffer than it can hold. Functions like `strcpy()` and `gets()` lack bounds checking. If an attacker overflows a local character array, they overwrite the saved EIP.

### 2.3 Shellcode and NOP Sleds
**Shellcode** is position-independent machine code that executes a payload (like spawning `/bin/sh`). A **NOP sled** (a sequence of No-Operation instructions, `0x90`) is prepended to the shellcode to make the exploit reliable despite slight uncertainties in the stack addresses.

---

## 3. Lab Architecture

```text
+------------------------------------------------------------------+
|           HOST MACHINE (Linux or Docker Container)               |
|                                                                  |
|  exploit3.c (attacker)           overflowexample.c (victim)      |
|  +-----------------------+       +--------------------------+    |
|  | Reads its own ESP     |       | void proc(char* str) {   |    |
|  | Estimates RET addr    |       |   char buf[50];          |    |
|  | Builds 80-byte payload|       |   strcpy(buf, str); ← !  |    |
|  | execve("./overflow"   |──────▶|   ...                    |    |
|  |        payload)       |       | }                        |    |
|  +-----------------------+       +--------------------------+    |
+------------------------------------------------------------------+
```

---

## 4. File Structure

```text
Experiment_21/
│
├── 📂  code/                       ← C source code files
│   ├── buffover.c                  ← Simple overflow demo
│   ├── buffover4.c                 ← Redirects execution to bar()
│   ├── exploit3.c                  ← NOP sled + shellcode exploit
│   ├── overflowexample.c           ← Target program (strcpy vulnerability)
│   └── shellcodeasm3.c             ← Shellcode viewer
│
├── 📂  simulation/                 ← Interactive browser simulation folder
│   ├── 🌐  index.html             ← Interactive browser simulation (open this!)
│   ├── 🎨  style.css              ← Dark glassmorphism theme
│   └── ⚙️   simulation.js          ← Simulation logic engine
│
├── 📚  Lecture21.pdf               ← Avinash Kak lecture notes
├── 📄  stack_smashing_annotated.txt← Reference notes
├── 📖  EXPLANATION.md              ← Detailed beginner-friendly explanation
└── 📖  README.md                   ← This file
```

---

## 5. File-by-File Breakdown

### `overflowexample.c`
- **Language**: C
- **Purpose**: Target application. Uses `strcpy(buf, str)` into a 50-byte buffer without bounds checking.

### `exploit3.c`
- **Language**: C
- **Purpose**: Constructs an 80-byte malicious payload containing a NOP sled, `/bin/sh` shellcode, and repeated copies of a guessed return address. Executes `overflowexample.c` with this payload.

---

## 6. How the Exploit Works

```text
STACK at runtime (grows downward):
┌───────────────────────────────┐ ← High Address
│  arg: str pointer             │
├───────────────────────────────┤
│  Saved Return Address (EIP)   │ ← OVERWRITTEN by attacker!
├───────────────────────────────┤
│  Saved Frame Pointer (EBP)    │ ← Corrupted
├───────────────────────────────┤
│  buf[0] … buf[49]  (50 bytes) │ ← NOP sled + shellcode start
└───────────────────────────────┘ ← Low Address (ESP here)
```

The payload overwrites `buf`, continues past the bounds, and overwrites the Saved EBP and EIP. The overwritten EIP points back into the NOP sled inside `buf`, sliding execution down into the shellcode.

---

## 7. How the Simulation Works

```text
index.html
├── Tab 1: Setup     → Creates Docker network and installs GCC/GDB
├── Tab 2: Concepts  → Animates the x86 stack frame layout
├── Tab 3: Overflow  → Demonstrates execution redirection and shellcode injection
├── Tab 4: GDB       → Interactive memory dump showing EIP corruption
└── Tab 5: Report    → Observation table and learning outcomes
```

---

## 8. How to Run — Real Docker Lab

> All commands below are written for **Windows PowerShell**.

```powershell
# 1. Create isolated network
docker network create --subnet=10.0.0.0/24 lab_net

# 2. Launch container
docker run -it --name exploit_node --network lab_net --ip 10.0.0.3 ubuntu:latest bash

# 3. Inside Container: Install dependencies
apt-get update && apt-get install -y gcc gcc-multilib gdb

# 4. Disable ASLR (for demonstration only)
echo 0 > /proc/sys/kernel/randomize_va_space

# 5. Compile without stack protections
gcc -fno-stack-protector -m32 -o overflowexample code/overflowexample.c
gcc -fno-stack-protector -m32 -o exploit3 code/exploit3.c

# 6. Run the exploit
./exploit3 100

# 7. Full cleanup
docker stop exploit_node
docker rm exploit_node
docker network rm lab_net
```

---

## 9. How to Run — Browser Simulation

1. Open **File Explorer** and navigate to:
   `C:\Users\himan\Desktop\Network_security\Experiment_21\simulation\`
2. Double-click **`index.html`** — opens in your default browser
3. Walk through the tabs: **Setup → Stack Concepts → Buffer Overflow → GDB Analysis → Report**

No server, no installation, no dependencies beyond a modern browser.

---

## 10. Troubleshooting & Debugging

**Issue: `cc1: error: unrecognized argument '-m32'`**
- **Cause**: The 32-bit development libraries are missing.
- **Solution**: Install `gcc-multilib` via `apt install gcc-multilib`.

**Issue: Exploit segfaults instead of giving a shell**
- **Cause**: The guessed return address offset is incorrect.
- **Solution**: Try different offsets: `./exploit3 50`, `./exploit3 150`, or `./exploit3 200`. Alternatively, ensure ASLR is disabled.

---

## 11. Results and Observations

| # | Action | Tool/Command | Observed Result |
|---|--------|--------------|-----------------|
| 1 | Compile Target | `gcc -fno-stack-protector -m32` | ✅ Vulnerable 32-bit binary created |
| 2 | Disable ASLR | `echo 0 > /proc/sys/...` | ✅ Stack addresses become deterministic |
| 3 | Simple Overflow | `./buffover4 "AAAAAAAAAAAAA"` | ❌ Execution redirected unexpectedly |
| 4 | Run Exploit | `./exploit3 100` | ❌ Root shell (`/bin/sh`) spawned |
| 5 | GDB Inspection | `x/20xw $esp` | ✅ Verified return address corruption |

---

## 12. Learning Outcomes

- ✅ Understood x86 stack layout, frame pointers, and return addresses.
- ✅ Identified vulnerabilities in unbounded copy functions like `strcpy()`.
- ✅ Analyzed how to craft NOP sleds and shellcode.
- ✅ Injected shellcode to subvert execution flow and spawn an interactive shell.
- ✅ Explored modern defenses: Stack Canaries, ASLR, and NX (Non-Executable memory).

---

## 13. Disclaimer

> This experiment is conducted in a **fully isolated Docker bridge network** for educational purposes only, as part of the **Avinash Kak Network Security course at Purdue University**. Do not use these techniques against systems you do not own.
