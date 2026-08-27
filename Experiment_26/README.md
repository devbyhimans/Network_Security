<div align="center">

```text
███╗   ███╗ ██████╗███╗   ███╗ ██████╗
████╗ ████║██╔════╝████╗ ████║██╔════╝
██╔████╔██║██║     ██╔████╔██║██║     
██║╚██╔╝██║██║     ██║╚██╔╝██║██║     
██║ ╚═╝ ██║╚██████╗██║ ╚═╝ ██║╚██████╗
╚═╝     ╚═╝ ╚═════╝╚═╝     ╚═╝ ╚═════╝
```

# Experiment 26 — MCMC Sampling & Small-World Networks

![Perl](https://img.shields.io/badge/Language-Perl-39457E?style=flat-square&logo=perl)
![Concept](https://img.shields.io/badge/Concept-Statistical_Modeling-2496ED?style=flat-square)
![Tool](https://img.shields.io/badge/Tool-Graphviz-purple?style=flat-square)
![Status](https://img.shields.io/badge/For-Educational%20Use%20Only-red?style=flat-square)

> **Explores probabilistic tools used in network security. Demonstrates MCMC sampling of a bimodal distribution, and the construction of a Watts-Strogatz small-world network. Shows how botnets use small-world topologies for resilience.**

</div>

---

## 📑 Table of Contents

1. [What This Experiment Is About](#1-what-this-experiment-is-about)
2. [Core Concepts](#2-core-concepts)
3. [Lab Architecture](#3-lab-architecture)
4. [File Structure](#4-file-structure)
5. [File-by-File Breakdown](#5-file-by-file-breakdown)
6. [How the Models Work](#6-how-the-models-work)
7. [How the Simulation Works](#7-how-the-simulation-works)
8. [How to Run — Real Local Lab](#8-how-to-run--real-local-lab)
9. [How to Run — Browser Simulation](#9-how-to-run--browser-simulation)
10. [Troubleshooting & Debugging](#10-troubleshooting--debugging)
11. [Results and Observations](#11-results-and-observations)
12. [Learning Outcomes](#12-learning-outcomes)
13. [Disclaimer](#13-disclaimer)

---

## 1. What This Experiment Is About

This lab explores mathematical modeling techniques crucial for security research. We use Markov Chain Monte Carlo (MCMC) to sample from complex probability densities, and we construct Watts-Strogatz graphs to demonstrate the "small-world phenomenon" — a topology heavily favored by resilient P2P botnets.

| Phase | Technique | Tool Used |
|-------|-----------|-----------|
| Statistical Sampling | Metropolis-Hastings MCMC | Perl `Math::Random` |
| Graph Theory | Watts-Strogatz & Floyd-Warshall | Perl & Graphviz |

---

## 2. Core Concepts

### 2.1 Markov Chain Monte Carlo (MCMC)
A method to generate samples from a complex probability distribution by simulating a random walk (Markov chain) that gravitates towards high-probability regions.

### 2.2 Small-World Networks
A graph where most nodes are not neighbors, but most nodes can be reached from every other node by a small number of hops. Characterized by high clustering and short average path lengths.

### 2.3 Watts-Strogatz Model
An algorithm to generate small-world graphs. It starts with a regular ring lattice and randomly rewires edges with probability `p`. A critical phase transition occurs around `p ≈ 0.01` where path length drops significantly but clustering remains high.

---

## 3. Lab Architecture

```text
+------------------------------------------------------------------+
|               HOST MACHINE (No Docker required!)                  |
|                                                                  |
|   +---------------------------+   +---------------------------+  |
|   |  Metropolis_Hastings.pl   |   |     small_world.pl        |  |
|   |                           |   |                           |  |
|   |  Target: π(x) = bimodal   |   |  Build ring lattice       |  |
|   |  Proposal: N(x, σ²)       |   |  N=20 nodes, K=4          |  |
|   |  Loop 500 times           |   |  Rewire edges p=0.08      |  |
|   |  → histogram.gif output   |   |  Floyd-Warshall O(N³)     |  |
|   +---------------------------+   +---------------------------+  |
+------------------------------------------------------------------+
```

---

## 4. File Structure

```text
Experiment_26/
│
├── 📂  code/                       ← Perl source code files
│   ├── Metropolis_Hastings.pl      ← MCMC sampler implementation
│   └── small_world.pl              ← Network topology & Floyd-Warshall script
│
├── 📂  simulation/                 ← Interactive browser simulation folder
│   ├── 🌐  index.html             ← Interactive browser simulation (open this!)
│   ├── 🎨  style.css              ← Dark glassmorphism theme
│   └── ⚙️   simulation.js          ← Simulation logic engine
│
├── 📚  Lecture26.pdf               ← Avinash Kak lecture notes
├── 📖  EXPLANATION.md              ← Detailed beginner-friendly explanation
└── 📖  README.md                   ← This file
```

---

## 5. File-by-File Breakdown

### `Metropolis_Hastings.pl`
- **Language**: Perl
- **Purpose**: Generates 500 samples from a bimodal target distribution (peaks at x=0 and x=10). Uses `GD::Graph` to plot the resulting histogram, demonstrating the detailed balance condition.

### `small_world.pl`
- **Language**: Perl
- **Purpose**: Constructs a ring lattice, rewires edges according to probability `p`, and uses the Floyd-Warshall algorithm to compute the average shortest path length and clustering coefficient. Outputs a `.dot` file for visualization.

---

## 6. How the Models Work

**MCMC:** Proposes a new state from a Normal distribution centered on the current state. Computes an acceptance ratio based on the target density. Accepts the new state if it is more probable, or probabilistically if it is less probable.

**Small World:** The Floyd-Warshall algorithm computes shortest paths between all node pairs in O(N³) time. The script runs this over a range of `p` values to demonstrate that `L(p)` (path length) drops dramatically before `C(p)` (clustering) does.

---

## 7. How the Simulation Works

```text
index.html
├── Tab 1: Setup     → Installs Perl and CPAN modules
├── Tab 2: MCMC      → Animates the real-time building of a bimodal histogram
├── Tab 3: Graph     → Draws the Watts-Strogatz network on an HTML5 Canvas
├── Tab 4: Results   → Calculates and displays the p-value curve table
└── Tab 5: Report    → Observation table and learning outcomes
```

---

## 8. How to Run — Real Local Lab

> All commands below are written for a **Linux shell** (or WSL). Docker is not strictly necessary.

```bash
# 1. Install dependencies
sudo apt-get update && sudo apt-get install -y perl cpanminus libgd-perl graphviz

# 2. Install CPAN statistical modules
cpanm Math::Random Algorithm::MinMax GD::Graph GD::Graph::bars GD::Graph::lines

# 3. Run MCMC Sampling
perl code/Metropolis_Hastings.pl
# Check the generated histogram.gif

# 4. Run Small World Network simulation
perl code/small_world.pl out.dot

# 5. Visualize the Graph
neato -Tpng out.dot -o small_world_graph.png
```

---

## 9. How to Run — Browser Simulation

1. Open **File Explorer** and navigate to:
   `C:\Users\himan\Desktop\Network_security\Experiment_26\simulation\`
2. Double-click **`index.html`** — opens in your default browser
3. Walk through the tabs: **Setup → MCMC Sampling → Small-World Network → Results Analysis → Report**

No server, no installation, no dependencies beyond a modern browser.

---

## 10. Troubleshooting & Debugging

**Issue: `Can't locate Math/Random.pm` or `GD/Graph.pm`**
- **Cause**: Required Perl modules are missing.
- **Solution**: Run `cpanm Math::Random GD::Graph` and ensure `libgd-dev` is installed via `apt`.

**Issue: `neato: command not found`**
- **Cause**: Graphviz is not installed.
- **Solution**: Run `sudo apt-get install graphviz`.

---

## 11. Results and Observations

| # | Action | Tool/Command | Observed Result |
|---|--------|--------------|-----------------|
| 1 | MCMC Run | `perl Metropolis_Hastings.pl` | ✅ `histogram.gif` shows peaks at x=0, x=10 |
| 2 | Graph Run | `perl small_world.pl` | ✅ Output dot file generated |
| 3 | Small World p=0.01 | Output Analysis | ❗ L(p)/L(0) = 0.70, C(p)/C(0) = 0.88 |
| 4 | Random Graph p=1.0 | Output Analysis | ❗ L(p)/L(0) = 0.38, C(p)/C(0) = 0.21 |

---

## 12. Learning Outcomes

- ✅ Understood Metropolis-Hastings MCMC sampling mechanics.
- ✅ Implemented Watts-Strogatz ring lattice rewiring.
- ✅ Utilized the Floyd-Warshall algorithm to compute graph diameter.
- ✅ Identified the critical `p=0.01` transition zone for small-world properties.
- ✅ Analyzed how botnets use small-world topology for fast propagation and resilience against node takedowns.

---

## 13. Disclaimer

> This experiment is conducted for educational purposes only, as part of the **Avinash Kak Network Security course at Purdue University**. The topological models explored are foundational to understanding advanced persistent threats (APTs) and modern botnet architectures.
