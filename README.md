# 🛡️ Network Security Labs & Interactive Exploitation Dashboard

An interactive, high-performance web dashboard featuring in-browser cybersecurity simulations, reconnaissance tools, exploit demonstrators, and defense mechanisms based on the Computer and Network Security curriculum at Purdue University.

[![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![HTML5 / Modern JS](https://img.shields.io/badge/Frontend-Vanilla_JS_%2B_Tailwind_CSS-06B6D4.svg)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![Performance](https://img.shields.io/badge/Performance-60FPS_GPU_Accelerated-8B5CF6.svg)](#features--uiux-architecture)
[![Purdue Security](https://img.shields.io/badge/Course_Materials-Prof._Avinash_Kak-EA580C.svg)](https://engineering.purdue.edu/kak/compsec/)

---

## 📖 Course Reference & Acknowledgments

All theoretical foundations, exploit concepts, algorithmic formulations, and reference implementations featured in these laboratory simulations are based upon the renowned lecture materials and course notes created by **Prof. Avinash Kak** (Purdue University).

🔗 **Official Course Website & Lectures:** [Purdue University Computer and Network Security (Prof. Avinash Kak)](https://engineering.purdue.edu/kak/compsec/)

---

## 🚀 Overview of Laboratory Experiments

This repository hosts live, client-side interactive simulations for 8 advanced cybersecurity experiments. Each experiment provides an intuitive graphical interface demonstrating packet flows, memory layouts, payload deliveries, and defensive mitigations.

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

## ✨ Features & UI/UX Architecture

The central dashboard (`index.html`) is built from the ground up with modern front-end animation and performance standards:

- **GPU-Accelerated 60+ FPS Rendering**: Strictly leverages compositor properties (`transform: translate3d(...)`, `scale3d`, `rotateX/Y` and `opacity`) with zero layout-triggering mutations during animations.
- **Organic Motion Curves**: Uses custom exponential and spring easing curves (`cubic-bezier(0.16, 1, 0.3, 1)` and `cubic-bezier(0.34, 1.56, 0.64, 1)`) for natural acceleration and tactile feedback.
- **Dynamic 3D Parallax & Spotlight**: Interactive 3D tilt responds instantly to cursor movements with extruded parallax layering for card elements.
- **Celestial Illumination Moon & Ambient Tracking**: Features a radiant, outward-fading celestial dome along with a cursor-following ambient light orb with battery-saving idle detection.
- **Dynamic Theming (Light & Dark Modes)**: Instant switching between Dark (Deep Pink & Violet) and Light (Warm Amber & Sunrise Orange) with saved `localStorage` preferences.
- **Scroll Reveals via IntersectionObserver**: Zero-layout lag scroll triggers that asynchronously reveal elements with staggered column delays as they enter the viewport.
- **Full Accessibility Support**: Implements complete `@media (prefers-reduced-motion: reduce)` fallbacks for motion sensitivity.

---

## 🛠️ Local Development & Quick Start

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
   
   Or using Node.js (`npx serve`):
   ```bash
   npx serve .
   ```

3. **Open in browser:**
   Navigate to [http://localhost:8080](http://localhost:8080) to interact with the dashboard and simulations.

---

## 👨‍💻 Author & Engineering

Simulations, interactive dashboard, and front-end animations engineered by **[HIMANSHU](https://github.com/devbyhimans)**.

*Special credit to **Prof. Avinash Kak** for the underlying course lecture series at Purdue University.*
