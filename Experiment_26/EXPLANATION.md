# 🎓 Beginner-Friendly Guide to Experiment 26: MCMC Sampling & Small-World Networks

Welcome! This document explains **everything** happening in Experiment 26 in plain, simple English. Discover how computers can intelligently sample from complex probability distributions using Markov chains, and how the internet, social networks, and even botnets share a surprising hidden structure called the "small-world phenomenon"!

---

## 💡 1. The Real-World Analogy (What is Happening Here?)

### MCMC — The Random Hiker on a Mountain Range

Imagine a hiker dropped onto a mountain range in thick fog. They can't see the whole landscape, but they want to understand it — specifically, which valleys get the most rainfall (are most probable). The hiker uses this strategy:

1. Look at the current spot (current state `x`)
2. Take a random step in any direction (proposal `y`)
3. If the new spot is *higher* (more probable), always step there
4. If the new spot is *lower*, flip a biased coin — sometimes step there, sometimes stay
5. After thousands of steps, the hiker has spent the *most time in the deepest valleys* — which is exactly the sampling goal!

This is **Metropolis-Hastings MCMC** — a "random walk" that converges to spend time proportional to the target probability distribution.

### Small-World Networks — The "Six Degrees of Separation"

The famous idea: *"Every person on Earth is connected to every other person by at most 6 social links."* Stanley Milgram proved this in 1967 by asking Boston residents to forward a letter to a stranger in Kansas using only personal acquaintances.

How? Because most people know their neighbors (high clustering), but a few people know someone far away (long-range "shortcut" links). A network with **both** properties — tight local clusters AND a few long-range shortcuts — is called a **small-world network**.

The internet, the World Wide Web, neural networks, and yes, **botnets** all exhibit this structure.

---

## 🔍 2. "What Thing Is What?" (Glossary of Key Terms)

| Term | What It Means in Simple Words |
| :--- | :--- |
| **MCMC** | Markov Chain Monte Carlo — using a Markov chain (random walk) to generate samples from a probability distribution that would be impossible to sample from directly. |
| **Markov Chain** | A sequence of random states where the next state depends *only* on the current state (not history). Like a forgetful drunk's random walk. |
| **Monte Carlo** | Any method that uses repeated random sampling to compute numerical results. Named after the Monte Carlo casino. |
| **Target Distribution π(x)** | The probability distribution we want to sample from. In this experiment: a bimodal mixture of two Gaussians. |
| **Proposal Distribution q(y\|x)** | A simpler distribution we use to suggest the next state. Here: a Normal distribution centred on the current state: `N(x, σ²)`. |
| **Acceptance Ratio α** | `α = min(1, π(y)/π(x))` for symmetric proposals. Determines whether we accept the proposed state. If α ≥ random(0,1), accept. |
| **Burn-in Period** | The first ~10% of MCMC samples are discarded because the chain hasn't yet converged to the target distribution — they're biased by the starting point. |
| **Bimodal Distribution** | A probability density with *two* peaks. Our target has peaks at x=0 (weight 30%) and x=10 (weight 70%). |
| **Histogram** | A bar chart showing how many samples fell in each bin — visually approximates the target distribution. |
| **Small-World Network** | A graph that has both: short average path lengths (like a random graph) AND high clustering coefficients (like a regular lattice). |
| **Watts-Strogatz Model** | A specific algorithm to *construct* a small-world network: start with a ring lattice, then randomly rewire edges with probability p. |
| **Ring Lattice** | A graph where N nodes form a ring, and each node connects to its K nearest neighbors. Regular, highly clustered, but with long path lengths. |
| **Rewiring Probability p** | The chance that any given edge gets "rewired" to a random distant node. Low p = near-regular; high p = near-random; p ≈ 0.01 = small world! |
| **Clustering Coefficient C** | For node v: fraction of v's neighbors that are also connected to each other. Measures "how cliquey" the neighborhood is. |
| **Average Path Length L** | The mean number of hops to travel between any two nodes in the graph. Short L = easy to reach any node quickly. |
| **Floyd-Warshall Algorithm** | A classic O(N³) dynamic programming algorithm that computes the shortest path between *every pair* of nodes in a graph simultaneously. |
| **Graph Diameter** | The longest shortest path in the graph — the worst-case number of hops between any two nodes. |
| **DOT Format** | A text-based graph description language. Output of `small_world.pl` — readable by Graphviz's `neato` command to generate visual graphs. |
| **GD::Graph** | A Perl module for generating charts (bar graphs, line plots) as GIF/PNG image files. |

---

## 🏗️ 3. Lab Architecture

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
|   |                           |   |  → L(p)/L(0), C(p)/C(0)  |  |
|   |  Uses: Math::Random       |   |  → out.dot → neato graph  |  |
|   |        GD::Graph::bars    |   |  Uses: GD::Graph::lines   |  |
|   +---------------------------+   +---------------------------+  |
|                                                                  |
|                    Perl 5.x + CPAN modules                        |
+------------------------------------------------------------------+
```

---

## ⚙️ 4. MCMC: Step-by-Step Algorithm

### Metropolis-Hastings Algorithm — Detailed Walkthrough

```text
Initialization:
  x₀ = 0.0   (starting state)
  σ = 3.0    (proposal width — how far to step)
  N = 500    (number of samples to generate)

Loop from t = 0 to 499:
  ┌─────────────────────────────────────────────────────────────┐
  │ 1. PROPOSE: y = x_t + Normal(0, σ²)                         │
  │    → Take a random step drawn from N(0, σ²)                  │
  │                                                             │
  │ 2. COMPUTE π(x_t) and π(y):                                  │
  │    π(x) = 0.3·e^(-0.2x²) + 0.7·e^(-0.2(x-10)²)            │
  │                                                             │
  │ 3. ACCEPTANCE RATIO:                                         │
  │    α = min(1, π(y) / π(x_t))                               │
  │    → If y is more probable: α = 1.0 (always accept)        │
  │    → If y is less probable: α < 1.0 (sometimes accept)     │
  │                                                             │
  │ 4. ACCEPT/REJECT:                                            │
  │    u = random number uniform [0, 1]                         │
  │    if u ≤ α:  x_{t+1} = y     (accepted — move to y)       │
  │    else:      x_{t+1} = x_t   (rejected — stay at x_t)     │
  └─────────────────────────────────────────────────────────────┘

After 500 iterations:
  → Draw histogram of all x values collected
  → Should show ~30% samples near x=0, ~70% near x=10
  → Matches π(x)!
```

### Why Does This Work?

The key insight: if you accept moves uphill (to more probable states) always, and accept moves downhill (to less probable states) *probabilistically*, the chain will naturally spend more time in high-probability regions.

Over many steps, the **fraction of time spent at any value x** converges to **π(x)**. This is called the **detailed balance condition** — a mathematical guarantee that the chain's stationary distribution is exactly the target π(x).

---

## ⚙️ 5. Small-World Network: Step-by-Step Construction

### Building the Watts-Strogatz Graph

```text
Phase 1 — Build Ring Lattice (p = 0):
  ┌─ 20 nodes arranged in a circle (0, 1, 2, ..., 19)
  ├─ Each node connects to K=4 nearest neighbors (2 left, 2 right)
  ├─ Result: 40 edges total
  ├─ L(0) = large (to go from node 0 to node 10, must hop around ring)
  └─ C(0) = 0.5 (very high — neighbors are also connected to each other)

Phase 2 — Rewire with probability p = 0.08:
  For each of the 40 edges (u, v):
    ├─ Generate random r ∈ [0, 1]
    └─ If r < p = 0.08:
         Pick a random new target w ≠ u (not already connected)
         Replace edge (u, v) with (u, w)    ← SHORTCUT CREATED!

Phase 3 — Measure graph properties:
  ┌─ Run Floyd-Warshall: compute all-pairs shortest paths
  ├─ L(p) = mean of all shortest path lengths
  └─ C(p) = mean clustering coefficient across all nodes
```

### Floyd-Warshall — How It Finds ALL Shortest Paths

```text
dist[i][j] = 1 if edge(i,j) exists, else ∞, else 0 if i=j

For k = 0 to N-1:          ← try using node k as "relay"
  For i = 0 to N-1:
    For j = 0 to N-1:
      if dist[i][k] + dist[k][j] < dist[i][j]:
        dist[i][j] = dist[i][k] + dist[k][j]  ← found shorter path via k!

After O(N³) operations: dist[i][j] = shortest path from i to j for ALL pairs
```

Think of it as: "Can I get from A to B faster by going through C?" — tried for every possible C.

---

## 💻 6. Code Breakdown

### `Metropolis_Hastings.pl` — Key Subroutines

```perl
# Target density: bimodal mixture of two Gaussians
sub desired_density {
    my $x = shift;
    return 0 unless ($x > -10 && $x < 20);
    return 0.3 * exp(-0.2 * $x**2) + 0.7 * exp(-0.2 * ($x - 10)**2);
}

# Main MCMC loop
my $x = 0;                          # starting state
for my $i (0 .. $num_samples - 1) {
    my $y = $x + random_normal(0, $sigma);   # propose new state
    my $alpha = min(1, desired_density($y) / desired_density($x));
    my $u = rand();                 # uniform [0,1]
    $x = ($u <= $alpha) ? $y : $x; # accept or reject
    push @samples, $x;
    print "Iteration number: $i\n" if $i % 50 == 0;
}
# Then plot histogram using GD::Graph::bars
```

### `small_world.pl` — Key Subroutines

```perl
# Rewire edges with probability p
sub rewire_edges {
    my ($adj, $p) = @_;
    for my $u (0 .. $N-1) {
        for my $v (keys %{$adj->{$u}}) {
            if (rand() < $p) {             # rewire this edge?
                my $w = int(rand($N));
                next if $w == $u || exists $adj->{$u}{$w};
                delete $adj->{$u}{$v};    # remove old edge
                $adj->{$u}{$w} = 1;       # add shortcut!
            }
        }
    }
}

# Clustering coefficient for node v
sub clustering_coefficient {
    my ($v, $adj) = @_;
    my @neighbors = keys %{$adj->{$v}};
    my $k = scalar @neighbors;
    return 0 if $k < 2;
    my $triangles = 0;
    for my $i (@neighbors) {
        for my $j (@neighbors) {
            $triangles++ if exists $adj->{$i}{$j};
        }
    }
    return $triangles / ($k * ($k - 1));
}
```

---

## 📊 7. The Small-World "Sweet Spot"

This is the most important result of the experiment:

| p | L(p)/L(0) | C(p)/C(0) | Meaning |
| :--- | :--- | :--- | :--- |
| **0.0001** | **1.00** | **1.00** | Pure ring lattice — long paths, highly clustered |
| **0.001** | **0.93** | **0.97** | Barely changed |
| **✨ 0.01** | **✨ 0.70** | **✨ 0.88** | **SMALL WORLD** — big drop in L, C stays high! |
| **0.1** | **0.44** | **0.52** | Transition zone |
| **1.0** | **0.38** | **0.21** | Random graph — short paths, low clustering |

The "small-world zone" at p ≈ 0.01 is magical: just a tiny fraction of edges rewired as long-range shortcuts **dramatically reduces path lengths** while local clustering remains almost unchanged. This is exactly what makes the internet, social networks, and botnets so efficient!

---

## 🛡️ 8. Security Implications — Why Should We Care?

### Small-World Botnets

Modern P2P botnets (like Kelihos, ZeroAccess) deliberately use small-world topology:
- Each bot knows ~5 "close" peers (local clustering)
- A few bots also know distant peers in other countries (long-range shortcuts)
- Result: C&C commands propagate to all bots in just log(N) hops
- **Hard to take down** — removing any single node barely affects connectivity

### Malware Propagation Speed

In a small-world network with N nodes and average degree K:
```
Average hops to reach any node ≈ log(N) / log(K)
```
For N=10,000 bots and K=5: only ~6 hops to reach any bot — the "six degrees" in action!

### Targeted Attack Strategy

Small-world networks are:
- **Robust to random failures** (removing random nodes barely changes diameter)
- **Fragile to targeted hub attacks** (removing the few high-degree hub nodes breaks the network)

This means defenders should identify and **sinkhole hub nodes** (highly connected bots) to collapse the botnet's small-world structure.

---

## 📊 9. Expected Results & Verification

| Action | Command | What You Observe |
| :--- | :--- | :--- |
| **Run MCMC** | `perl Metropolis_Hastings.pl` | Iterations printed every 50 steps; `histogram.gif` shows bimodal peaks at x=0 and x=10 |
| **Inspect acceptance** | Watch output | Some iterations show "accepted", some "rejected" based on α |
| **Run Small World** | `perl small_world.pl out.dot` | p-curve printed: L drops at p=0.01 while C stays high |
| **Visualize graph** | `neato -Tpng out.dot -o graph.png` | Circular graph with most edges local (blue) and a few rewired long-range edges (red) |
| **Verify bimodal** | Open `histogram.gif` | ~30% of bars near x=0, ~70% of bars near x=10 |

---

## 🌟 Summary Checklist

- ✅ **MCMC** generates samples from complex distributions by doing a random walk that "prefers" high-probability regions
- ✅ **Metropolis-Hastings** is the specific algorithm: propose → compute ratio → accept/reject
- ✅ **Burn-in** discards early biased samples before the chain converges
- ✅ **Small-world networks** have both short average path lengths AND high clustering coefficients
- ✅ **Watts-Strogatz** constructs small worlds by rewiring a ring lattice's edges with probability p
- ✅ **Floyd-Warshall** computes all-pairs shortest paths in O(N³) — essential for measuring L(p)
- ✅ The **small-world sweet spot** is at p ≈ 0.01 — tiny rewiring gives huge benefits
- ✅ The **internet, social networks, and botnets** all exhibit small-world structure — making them fast to traverse but also vulnerable to targeted hub attacks
