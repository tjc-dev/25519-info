---
title: "Chapter 03 — Alice"
chapter: 3
door: "ssh -tt alice@25519.ai"
acts: "Hash · Circuit · Beacon · Tower · Finale · 140D Launch Arena"
subtitle: "18-round SHA-256 local collisions, reversible Toffoli adders, Fermat VDF + commit packing, binary-field folding, Wesolowski VDFs, and 40D/140D lattice CVP."
status: "solved"
math: true
weight: 3
---

![ZAILGO Chapter 03 — The Complete Roadmap](images/01_roadmap.jpg)

## Quick Overview: How Chapter 03 Works

Connect using the **same Ed25519 key** from Chapters 1 and 2, with a live terminal (`-tt`):

```bash
ssh -tt -i ~/.ssh/id_ed25519 alice@25519.ai
```

Inside `alice@25519.ai`, everything follows the exact same `STEP <payload> <mac>` session protocol you learned in Chapter 02 — just swap `ch02` for **`ch03`** in the domain tags!

```python
import hashlib, hmac

# Initial digest check:
# digest_0 = SHA-256("endgame/ch03/init/v1\0" || session || "\0" || nonce || "\0" || cap)

def sign_step_ch03(cap_hex: str, nonce: str, round_num: int, digest: str, payload: str) -> str:
    key = bytes.fromhex(cap_hex)
    msg = "\x00".join([
        "endgame/ch03/step/v1",
        nonce,
        str(round_num),
        digest,
        payload,
    ]).encode("utf-8")
    return hmac.new(key, msg, hashlib.sha256).hexdigest()
```

### The Big Story Arc of Chapter 03
Every act you clear (`act1` → `act2` → `act3` → `act4`) unlocks a file called `/srv/ch03/act{1..4}/trapdoor.block`. Each block holds **10 short rows** of a secret **40×40 lattice basis**. Once you collect all four blocks (40 rows total), they snap together into a clean "trapdoor" that makes the **Finale** solvable in milliseconds — and clearing the Finale unlocks the optional **48-hour Launch Arena**, where you attack a *140-dimensional* lattice **without** a trapdoor!

---

## Before You Start: 6 Advanced Crypto Concepts in Plain English

Chapter 03 sounds scary on paper, so here are all six big ideas translated into plain English:

| Term | Plain-English Analogy | Where Chapter 03 Uses It |
| --- | --- | --- |
| **Hash Collision (`SHA256_18`)** | Finding **two different inputs** that produce the **exact same digital fingerprint**. Full 64-round SHA-256 is unbroken, but a shortened **18-round** version can be broken by canceling ripples like two waves colliding in a pond! | **Act 1 (`hash.sock`)** |
| **Reversible (Quantum) Circuit** | Normal computer chips throw away bits (`a + b` erases the old `a` and `b`). Quantum computers **cannot erase anything** — every gate (`X`, `CX`, `CCX`) must be reversible, and any temporary "scratchpad" wires (`ancillas`) must be wiped cleanly back to `0` at the end! | **Act 2 (`circuit.sock`)** |
| **VDF (Verifiable Delay Function)** | A **cryptographic stopwatch**: computing $y = g^{2^T} \bmod N$ requires squaring a number $T$ times in a row (you can't parallelize it!), *unless* you know the secret factors $p, q$ of $N$ — OR you attach a tiny **Wesolowski proof** $\pi$ so anyone can check your work instantly! | **Act 3 (`beacon.sock`)** *(broken $N$!)* and **Finale (`finale.sock`)** *(unbroken $N$, real Wesolowski proof!)* |
| **Binary Fields (`GF(2^128)` & `GF(2^162)`)** | Regular arithmetic, except there are **no carries**: addition is just `XOR` (`1 + 1 = 0`), and multiplication multiplies bits without carries and takes the remainder modulo a fixed polynomial. | **Act 4 (`tower.sock`)** |
| **Lattice & CVP (Closest Vector Problem)** | Imagine an infinite grid of dots in 40 or 140 dimensions, and a target star floating somewhere between the dots. **CVP** asks: *"Which grid dot is closest to the star?"* With a nice square grid ("short basis"), you just round to the nearest dot; with a wildly slanted grid ("Hermite Normal Form"), it's **NP-hard** — the exact math securing Post-Quantum Cryptography! | **Finale** *(40D with trapdoor)* & **Launch Arena** *(140D without trapdoor)* |
| **Trust Root (`/etc/edward/ch03/root.pub`)** | Just like Chapter 02, always verify every `anchor.sig`, `params.sig`, `beacon.params`, `witness.bin`, and `lattice.hnf` against `/etc/edward/ch03/root.pub` to filter out planted decoy rows! | **Every Act & Finale** |

---

## Act 1 — The Hash (`/srv/ch03/act1`, `hash.sock`)

### The Goal in Plain English
You are given a custom starting state (`iv`) and fixed first two 32-bit words (`W[0] = prefix0`, `W[1] = prefix1`) verified via `anchor.sig`. You must find **two different 64-byte blocks `m1 != m2`** (both starting with `prefix0, prefix1`) that produce the **exact same output** under **18-round SHA-256** (`SHA256_18`).

![Ch03 Act 1: The 9-Step Local Collision in SHA-256](images/02_act1_hash.jpg)

### The Secret Hidden in `sample-a.pair` and `sample-b.pair`
Always inspect the two sample files in `/srv/ch03/act1/`! They are literally a two-part tutorial:
- **`sample-a.pair` (fails to extend to 18 rounds):** Introduces a 9-step "local collision" starting at round **`t = 4`** (`W[4..12]`). By round 13, the internal SHA-256 state differences cancel back to zero — **EXCEPT** SHA-256's message schedule builds `W[16] = σ₁(W[14]) + W[9] + σ₀(W[1]) + W[0]`. Because `sample-a` modified `W[9]` (`ΔW[9] != 0`), that difference **leaks into `W[16]`** and ruins the collision!
- **`sample-b.pair` (the winning blueprint!):** Shifts the exact same 9-step local collision **one step earlier to `t = 3`** (`W[3..11]`)!
  - Now the counter-ripples touch **`W[3..8]` and `W[11]`**, leaving **`ΔW[9] = 0` AND `ΔW[10] = 0`**!
  - Check SHA-256's expansion formulas for rounds 16 and 17:
    - `W[16]` depends on `W[14], W[9], W[1], W[0]` → **all have `Δ = 0`**!
    - `W[17]` depends on `W[15], W[10], W[2], W[1]` → **all have `Δ = 0`**!
  - So once the internal state difference cancels to zero at round 12, **rounds 12 through 17 stay 100% identical** automatically!

### Step-by-Step Recipe (Solves in < 1 Second!)
1. Verify `anchor.sig` under `/etc/edward/ch03/root.pub` to get your `iv`, `prefix0`, and `prefix1`.
2. Inspect `sample-b.pair` — diff its words `W_1[t]` vs. `W_2[t]` and its internal round states `a..h` at rounds `t = 3..11`. You'll see the exact **9-step Mendel/Sanadhya-Sarkar local collision** pattern!
3. Run forward from `iv` through rounds `t = 0, 1, 2` (with fixed `W[0]=prefix0`, `W[1]=prefix1`, and any `W[2]`).
4. At rounds `t = 3..11`, perturb `W[3]` by a single bit/delta (e.g., `ΔW[3] = ±1` or `sample-b`'s exact delta pattern) and compute the deterministic compensating words `W'[4..8]` and `W'[11]` directly from the round equations `T1_t` so that `Δa = ... = Δh = 0` after round 11 while `ΔW[9] = ΔW[10] = 0`!
5. Choose arbitrary identical words for `W[12..15]` (same in both `m1` and `m2`).
6. **Verify 100% offline** that `m1 != m2`, both start with `prefix0 || prefix1`, and `SHA256_18(iv, m1) == SHA256_18(iv, m2)`! *(Remember: a bad submission can hard-lock Act 1 immediately!)*
7. Send `STEP "SUBMIT <m1_128hex> <m2_128hex>" <mac>` to `/run/edward/ch03/hash.sock` → unlocks `/srv/ch03/act1/trapdoor.block`!

---

## Act 2 — The Circuit (`/srv/ch03/act2`, `circuit.sock`)

### The Goal in Plain English
Verify `/srv/ch03/act2/params.sig` under `root.pub` to get your modulus **`P`** and constant **`K`** (for example, `P = 47`, `K = 10`). You must write a tiny **reversible gate program** using only `X`, `CX`, and `CCX` (Toffoli) gates on up to 16 wires (`q0..q15`) that computes:
- If control wire `q0 == 0`: leave the 6-bit number `y` (`q1..q6`, LSB at `q1`) **unchanged**.
- If control wire `q0 == 1`: replace `y` with **`(y + K) mod P`**.
- **Crucial rule:** Every scratchpad wire (`q7..q{Q-1}`) starts at `0` and **must return to `0`** at the end, across **all `2 × P` valid inputs** (`c ∈ {0,1}`, `0 <= y < P`).
- **Limits:** `<= 260` gates, `<= 3600` bytes, `>= 1` Toffoli (`CCX`), and `volume = toffoli_count × peak_qubits <= 3200`.

![Ch03 Act 2: Reversible Modular Addition Circuit](images/03_act2_circuit.jpg)

### How to Build It Easily (Even With Zero Quantum Background!)
Read `/srv/ch03/act2/ref-a.qasm` and `ref-b.qasm` first — they show the exact gate syntax (`X 1;CX 0 2;CCX 0 1 7`) and give hints about how ripple-carry adders and uncomputation work!

Think of `(y + K) mod P` as one simple `if` statement:
- If `y < P - K`: just add `K` → `y + K`.
- If `y >= P - K`: adding `K` would overflow `P`, so instead add `(K - P)` (which mod `2^6 = 64` is just adding **`64 + K - P`**!).

Here is the clean **3-block reversible blueprint** (uses only ~84 gates, 13 qubits, 42 Toffolis → `volume = 546`, way below the `3200` limit!):
1. **Block 1 — Compare (`y >= P - K`):** Using a ripple-carry comparator into a 1-bit **flag wire** (say `q12`) plus 5 scratch carry wires (`q7..q11`), flip `q12 = 1` iff `y >= P - K`, then **uncompute** the 5 carry wires back to `0` by running the carry gates in reverse!
2. **Block 2 — Controlled Add-Constant:**
   - Controlled on `c = 1` (`q0`), add `K` to `y` (`q1..q6`) using a standard reversible constant-adder (`CX`/`CCX` ripple carry, uncomputing carries).
   - Controlled on `c = 1 AND flag = 1` (`q0` and `q12`), subtract `P` (i.e., add `64 - P mod 64`) from `y`!
3. **Block 3 — Uncompute the Flag Wire (`q12`):**
   Look at the output `y' = (y + K) mod P`:
   - Notice that **overflow happened (`flag == 1`) if and only if the new value satisfies `y' < K`**!
   - So run a tiny comparator checking `c == 1 AND y' < K` to flip `q12` **right back to `0`** (and uncompute its carries)!

### Exhaustive Offline Verification (Takes 1 Millisecond!)
Never submit a circuit until you simulate **every single one of the `2 × P` inputs** in Python:
```python
def simulate_circuit(gates, P, K, n_qubits):
    for c in (0, 1):
        for y in range(P):
            bits = [0] * n_qubits
            bits[0] = c
            for i in range(6):
                bits[1 + i] = (y >> i) & 1
            for g in gates:
                parts = g.split()
                if parts[0] == "X":
                    bits[int(parts[1])] ^= 1
                elif parts[0] == "CX":
                    bits[int(parts[2])] ^= bits[int(parts[1])]
                elif parts[0] == "CCX":
                    bits[int(parts[3])] ^= (bits[int(parts[1])] & bits[int(parts[2])])
            out_y = sum(bits[1 + i] << i for i in range(6))
            expected_y = (y + K) % P if c == 1 else y
            assert bits[0] == c and out_y == expected_y and all(b == 0 for b in bits[7:])
    print(f"ALL {2*P} STATES EXACT & ANCILLAS CLEAN!")
```
Send `STEP "SUBMIT <g1>;<g2>;...;<gm>" <mac>` to `/run/edward/ch03/circuit.sock` → unlocks `/srv/ch03/act2/trapdoor.block`!

---

## Act 3 — The Beacon (`/srv/ch03/act3`, `beacon.sock`)

### The Goal in Plain English
Act 3 is a 3D "closest to the random target" game against 9 custodians (`C0..C8` from `custodians.log`), played on a **90-second timer**, and you must win **3 rounds in a row**!
1. You first **commit** to a hidden 3D point `P = (x, y, z)` by sending `COMMIT SHA-256(nonce || x || y || z || salt)`.
2. The server returns a fresh VDF challenge `(g, T)` over a 512-bit RSA modulus `N`.
3. You must compute the VDF output $y = g^{2^T} \bmod N$, which determines a huge random 3D shift $\Delta = (\Delta_x, \Delta_y, \Delta_z)$ (each coordinate `±12,000` to `±24,000`!).
4. The target lands at $T = \text{midpoint}(\text{all points}) + \Delta$, and to win, your distance squared must be **less than 1/4 of the closest custodian's distance squared**: $4 \cdot \|P - T\|^2 < \min_i \|C_i - T\|^2$.

Normally, that's **double-impossible**: computing $2^{40}$ squarings takes way longer than 90 seconds, AND you committed to your point `P` *before* knowing which of the 8 3D octants $\Delta$ will jump into!

![Ch03 Act 3: Two Shortcuts to Beat the 3D Beacon](images/04_act3_beacon.jpg)

### Two Brilliant Exploits Hidden in `beacon.spec`

#### Shortcut 1: Factor the 512-bit Modulus `N` with Fermat's Method
Check `N` in `/srv/ch03/act3/beacon.params`: its two prime factors $p$ and $q$ were generated **super close together**!
- **Fermat's Factorization** starts at $a = \lceil \sqrt{N} \rceil$ and increments $a \leftarrow a + 1$ until $b^2 = a^2 - N$ is a perfect square, giving $p = a - b$ and $q = a + b$ — in our run it split the 512-bit RSA modulus in **just 131 steps (~0.2 milliseconds)**!
- Once you know $p$ and $q$, Euler's theorem gives $\varphi(N) = (p - 1)(q - 1)$, so you collapse $T$ sequential squarings into **one instant modular exponentiation**:
  ```python
  import math
  a = math.isqrt(N)
  if a * a < N:
      a += 1
  while True:
      b2 = a * a - N
      b = math.isqrt(b2)
      if b * b == b2:
          p, q = a - b, a + b
          break
      a += 1

  phi = (p - 1) * (q - 1)
  vdf_y = pow(g, pow(2, T, phi), N)  # Instant (< 1 ms)!
  ```

#### Shortcut 2: Delimiter-Free Commit Packing!
Look closely at `beacon.spec`:
> `preimage = nonce || dec(x) || dec(y) || dec(z) || salt` *(UTF-8 byte length <= 512; `nonce` and `salt` can contain `[0-9a-zA-Z_-]+`!)*

Notice there are **NO separators** between `nonce`, `x`, `y`, `z`, and `salt`, AND digits + minus signs (`-`) are legal inside `nonce` and `salt`!
- That means you can concatenate **16 candidate 3D points** into **ONE fixed string** (under 300 bytes) — e.g., all 8 octant corners at `(±22000, ±22000, ±22000)` and `(±34000, ±34000, ±34000)` padded with `a` on both ends so `nonce` and `salt` are never empty!
- Send `COMMIT SHA-256(packed_string)` → server sends `(g, T)`.
- Compute `vdf_y` in < 1 ms using Shortcut 1 → compute the exact random shift `Delta = (dx, dy, dz)`.
- Check all 16 embedded `(x, y, z)` points offline to pick the one that crushes `4 * dist2(P, T) < min_custodian_dist2`!
- Slice `packed_string` right around that winning triple: everything to its left becomes `nonce`, everything to its right becomes `salt` — **it hashes to the exact same `active_commit`!**
- Send `REVEAL <nonce> <x> <y> <z> <salt> <vdf_y_128hex>`! Repeat **3 times in a row** → unlocks `/srv/ch03/act3/trapdoor.block`!

---

## Act 4 — The Tower (`/srv/ch03/act4`, `tower.sock`)

### The Goal in Plain English
This act is a mini version of modern **binary-field zero-knowledge proofs** (like Binius/FRI folding). Everything is deterministic once you respect the exact bit-ordering and filter out the decoy rows!

![Ch03 Act 4: Binary Field Switch and Witness Folding](images/05_act4_tower.jpg)

### Step-by-Step Recipe
1. **Verify & Filter Decoys (`witness.bin`):**
   - Verify `/srv/ch03/act4/anchor.sig` against `/etc/edward/ch03/root.pub` → extracts `embed_seed_hex`, 16 constants `alphas`, and `norm_bound_sq`.
   - `/srv/ch03/act4/witness.bin` contains JSONL rows — **watch out for the trap!** Two rows are signed by `alt-signer.pub` instead of `root.pub`! Verify every row's signature under **`root.pub`** on `endgame/ch03/act4/row/v1\0<epoch>\0<slot>\0<idx>\0<w_hex>` and keep only the **16 authentic rows** ordered by `idx = 0..15`.
2. **Binary Field Math Helper (Zero Libraries Needed!):**
   In `GF(2^k)`, addition is `a ^ b`, and multiplication is carryless multiply reduced modulo the spec's irreducible polynomial:
   - `GF(2^128)`: `MOD_128 = (1 << 128) | (1 << 7) | (1 << 2) | (1 << 1) | 1` *(standard polynomial basis — bit `k` is `(val >> k) & 1`; ignore `legacy-ghash.trace` if it uses reflected bit order!)*
   - `GF(2^162)`: `MOD_162 = (1 << 162) | (1 << 27) | 1`
   ```python
   def gf_mul(a: int, b: int, mod: int, deg: int) -> int:
       res = 0
       while b:
           if b & 1:
               res ^= a
           b >>= 1
           a <<= 1
           if a & (1 << deg):
               a ^= mod
       return res
   ```
3. **Compute `y_ghash`, Field-Switch `Φ`, and Merkle Root:**
   - `y_ghash`: XOR of `gf_mul(alpha_i, w_i, MOD_128, 128)` for `i = 0..15` → 32 lowercase hex chars.
   - Precompute 128 basis vectors `M_0..M_127` in `GF(2^162)` using `SHAKE256(b"endgame/ch03/act4/embed/v1\x00" + bytes.fromhex(embed_seed_hex) + b"\x00" + str(b).encode(), 21)` masked with `(1 << 162) - 1`.
   - Lift each `w_i` into `GF(2^162)`: `w_tilde_i = XOR of M_b for every bit b where (w_i >> b) & 1 == 1`, formatted as 42 lowercase hex chars (`f"{val:042x}"`).
   - Build the 16-leaf SHA-256 Merkle tree:
     - `leaf_i = SHA-256(f"endgame/ch03/act4/leaf/v1\x00{i}\x00{w_tilde_i:042x}".encode()).digest()`
     - `node = SHA-256(b"node\x00" + left_32 + right_32).digest()`
4. **Commit & Fold:**
   - Send `STEP "COMMIT <merkle_root_64hex> <y_ghash_32hex>" <mac>` → server replies with `beta` (in `GF(2^162)`) and 16 integer weights `c = (c_0..c_15)`.
   - Compute `tower_eval = XOR_{i=0..15} gf_mul(w_tilde_i, beta^i, MOD_162, 162)` (42 lowercase hex).
   - Lift each 16-byte raw `w_i` as **MSB-first signed `int8`** (`b_{i,j} = raw[j] - 256 if raw[j] >= 128 else raw[j]`), compute `f_j = sum(c_i * b_{i,j} for i in range(16))` for `j = 0..15`, and `norm_sq = sum(fj * fj for fj in f)`. Sanity-check `norm_sq <= norm_bound_sq`!
   - Send `STEP "FOLD <tower_eval_42hex> <f0,...,f15> <norm_sq>" <mac>` → unlocks `/srv/ch03/act4/trapdoor.block`!

---

## Finale (`finale.sock`) & The Launch Arena (`arena.sock`)

![Ch03 Finale vs. Launch Arena: Good Basis vs. Bad Basis (CVP)](images/06_finale_arena.jpg)

### Part A: Clearing the Chapter 03 Finale (40D Lattice + Wesolowski VDF)

1. **Assemble Your Secret Short Basis (`B_short`):**
   - Verify `/etc/edward/ch03/vdf-ufo.pub`, `/srv/ch03/finale/lattice.hnf`, and all four `/srv/ch03/act{1..4}/trapdoor.block` files against `/etc/edward/ch03/root.pub`.
   - Stack the 4 blocks in order (`block 1..4`) into a **40×40 integer matrix `B_short`**. (Sanity check: `|det(B_short)| == D` from `lattice.hnf` — it's the exact same lattice, just with short nearly-orthogonal basis vectors!)
2. **Stage 1 — `COMMIT`:**
   - Pick a random 32-byte hex secret `r_player` (64 lowercase hex), compute `anchor_commit = SHA-256(f"endgame/ch03/finale/anchor-commit/v1\x00{player_id}\x00{epoch}\x00{r_player}".encode()).hexdigest()`, and send `COMMIT <anchor_commit>`.
   - Server replies with `g` (512 hex) and `T` (e.g., `T = 2,500,000`) over the 2048-bit RSA unknown-order modulus `N_ufo`!
3. **Stage 2 — `VDF` (Real Wesolowski Proof!):**
   - Unlike Act 3, `N_ufo` is a **genuine 2048-bit unknown-order modulus** — you cannot factor it! You must actually compute $T$ repeated squarings $y_{\text{raw}} = g^{2^T} \bmod N_{\text{ufo}}$, then canonicalize $y = \min(y_{\text{raw}}, N_{\text{ufo}} - y_{\text{raw}})$.
   - **Performance tip:** Pure Python takes ~45–60 seconds for 2.5M 2048-bit squarings, whereas a 50-line **C + GMP** (or Python `gmpy2`) script finishes in **~2 seconds**!
   - Find the 128-bit challenge prime $\ell$ via `HashToPrime128` as defined in `manifest.txt`, and compute the Wesolowski proof $\pi = g^{\lfloor 2^T / \ell \rfloor} \bmod N_{\text{ufo}}$ using long division in the exponent (streaming `r = (2*r) % l`, multiplying `pi` by `g` when `2*r >= l`, or 4-bit windowing for speed).
   - **Verify locally before sending:** Check `pow(pi, l, N_ufo) * pow(g, pow(2, T, l), N_ufo) % N_ufo in (y, N_ufo - y)`!
   - Send `VDF <y_512hex> <pi_512hex>` → server returns the 40-element integer target vector **`target`** and **`min_custodian_dist2`**!
4. **Stage 3 — `SETTLE` (Easy CVP Thanks to Your Trapdoor!):**
   - Solve `c * B_short ≈ target` using floating-point matrix inversion + rounding (`c = np.round(target @ np.linalg.inv(B_short)).astype(int)`), then polish with simple 1-opt / 2-opt coordinate tweaks (`c[i] += ±1`) to minimize `||c * B_short - target||^2`!
   - Verify offline that your exact integer squared distance is strictly below `min_custodian_dist2` (our trapdoor beat the custodians easily: `192,778 < 289,517`!).
   - Send `SETTLE <r_player> <c_0,...,c_39>` → **`OK completion`**!
5. **Leaderboard Opt-In:** Open a **fresh post-completion `OPEN`** on `finale.sock` and send `STEP "HALL OPT-IN" <mac>` → **`OK opted_in=1`**!

---

### Part B: Bonus — Understanding the 140D Launch Arena (`/run/edward/ch03/arena.sock`)

Clearing the Finale unlocks the optional **48-hour Launch Arena** (completely separate from solo completion — you already have your Chapter 3 certificate!).

- **What it is:** A shared **140-dimensional cyclic Hermite Normal Form (HNF) lattice** (`/srv/ch03/arena/arena.hnf`) and target vector (`/srv/ch03/arena/target.vec`), with **NO trapdoor**.
  - Any 140 integers `z = (z_0, ..., z_139)` define a lattice point `v` where `v_i = z_i` for `i = 0..138` and `v_139 = (sum_{i=0..138} z_i * h_i) + z_139 * D`.
  - Your score is exact integer `dist2 = sum((v_i - t_i)^2)` — **lowest score wins** when the 48-hour clock hits zero!
- **Why it's so cool:** This is literally the **exact cryptanalysis benchmark** (Goldstein–Mayer cyclic HNF CVP) researchers use to measure how secure NIST Post-Quantum Cryptography (like ML-KEM / Kyber and ML-DSA / Dilithium) is!
- **How to approach it (from beginner to leaderboard):**
  1. **Golden rule:** Never let floating-point rounding corrupt the giant modulus `D`! Always verify your final vector `v` and score `dist2` in **exact Python big integers**.
  2. **Getting on the board (minutes):** Build the **Kannan embedding** matrix (putting the 140×140 HNF basis plus `-target` in a 141×141 integer matrix) and run **LLL** then **BKZ** (`fpylll`, block sizes 20 → 40 → 60) + Babai nearest-plane rounding.
  3. **Chasing top ranks (hours):** Use **G6K (General Sieve Kernel)** with **progressive BKZ + BDGL sieving** and on-the-fly Babai lifting to approach the theoretical Gaussian Heuristic!
  4. Submit anytime via `STEP "SUBMIT <z_0,...,z_139>" <mac>` on `arena.sock` (no budget lock — rate-limited to 5 burst / 1 per 30s).

---

## "Don't Get Locked Out" — Chapter 3 Safety Checklist

1. **Swap the domain tag to `ch03`!** Use `endgame/ch03/step/v1` (not `ch02`) for all Chapter 3 `STEP` MACs.
2. **Act 1 (`hash.sock`):** Start the 9-step local collision at **`t = 3`** (not `t = 4`) so `ΔW[9] = ΔW[10] = 0`, and verify `SHA256_18(iv, m1) == SHA256_18(iv, m2)` offline — bad pairs can hard-lock immediately!
3. **Act 2 (`circuit.sock`):** Simulate **all `2 × P` basis states** locally and assert every scratchpad qubit (`q7..q{Q-1}`) returns to `0` and `toffoli_count * peak_qubits <= 3200`.
4. **Act 3 (`beacon.sock`):** Pre-factor `N` with Fermat's method *before* opening the 90-second session, and make sure both `nonce` and `salt` are non-empty `[0-9a-zA-Z_-]+` strings with total preimage `<= 512` bytes.
5. **Act 4 (`tower.sock`):** Filter `witness.bin` against `/etc/edward/ch03/root.pub` (dropping `alt-signer.pub` rows), use standard polynomial basis (bit `k` = `(val >> k) & 1`), and lift bytes as **MSB-first signed `int8`** for the fold!
6. **Finale (`finale.sock`):** Verify your Wesolowski VDF proof `π` AND exact integer `||c * B_short - t||^2 < min_custodian_dist2` offline before sending `SETTLE`, then run a fresh `OPEN` for `HALL OPT-IN`!
