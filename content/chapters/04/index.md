---
title: "Chapter 04 — Bob"
chapter: 4
door: "ssh -tt bob@25519.ai"
acts: "Layer-0 · Penrose · Torus · Relay · Core · Topdoor · 160D Phason Arena"
subtitle: "4×16-QAM modem steganography, a RISC-V Keccak-f[1600] sponge VM, imaginary quadratic class-group relations, an 8-probe ML-KEM-768 decapsulation oracle, 96D/160D Penrose phason lattices, Wesolowski VDFs, and hybrid post-quantum age."
status: "solved"
math: true
weight: 4
---

![ZAILGO Chapter 04 — The Complete Roadmap](images/01_roadmap.jpg)

## Quick Overview: How Chapter 04 Works

Connect using the **same Ed25519 SSH key** that cleared Chapters 01–03, with a live interactive PTY (`-tt`):

```bash
ssh -tt -i ~/.ssh/id_ed25519 bob@25519.ai
```

Inside `bob@25519.ai`, every socket under `/run/edward/ch04/` speaks the exact same round-chained `STEP <payload> <mac>` protocol from Chapters 02 and 03 — just swap the domain prefix to **`ch04`**:

```python
import hashlib, hmac

# Initial OPEN check:
# digest_0 = SHA-256("endgame/ch04/init/v1\0" || session || "\0" || nonce || "\0" || cap)
# Each reply header DIGEST verifies:
# digest_r = SHA-256("endgame/ch04/reply/v1\0" || nonce || "\0" || str(round_num) || "\0" || reply_line)

def sign_step_ch04(cap_hex: str, nonce: str, round_num: int, digest: str, payload: str) -> str:
    key = bytes.fromhex(cap_hex)
    msg = "\x00".join([
        "endgame/ch04/step/v1",
        nonce,
        str(round_num),
        digest,
        payload,
    ]).encode("utf-8")
    return hmac.new(key, msg, hashlib.sha256).hexdigest()
```

### The Big Story Arc of Chapter 04
Chapter 03 was **Alice** (`alice@25519.ai`); Chapter 04 is **Bob** (`bob@25519.ai`), descending through four underground **Strata** in Sub-Basement 12 before ascending to the **Topdoor**:

1. **Layer-0 (`penrose.sock`):** Decode the [Chapter 04 launch broadcast](https://x.com/wedtm/status/2130806190971985959) (audio spectrogram + rack-LED Morse + 4-carrier 16-QAM modem burst) to recover the 32-byte knock key `K_l0` and unlock `/srv/ch04/stratum1/`.
2. **Strata I–III (`penrose.sock`, `torus.sock`, `relay.sock`):** Reverse two stripped RISC-V binaries (`mirror.rv64`, `torus.rv64`) and an x86-64 oracle binary (`relay-418.elf`), dodge rogue-signed decoys (which cost **double budget**!), and complete a `T = 45,000,000` 2048-bit Wesolowski VDF at the end of each stratum. Clearing Strata I–III unlocks **`hints_1.bin`**, **`hints_2.bin`**, and **`hints_3.bin`** (12 signed sparse hint vectors total).
3. **Stratum IV (`core.sock`):** Navigate 4 sequential hops through a **96-dimensional Penrose cut-and-project ("phason") lattice** without letting your cumulative perpendicular drift wander outside the inner phason window — unlocking `/srv/ch04/stratum4/traversal.seal` and `/srv/ch04/topdoor/`.
4. **Finale (`topdoor.sock`) & 160D Phason Arena (`arena.sock`):** Complete the Alice-meets-Bob key exchange by binding a **hybrid post-quantum `age` (`mlkem768x25519`)** keypair (`STEP BIND`) and proving decapsulation (`STEP UNLOCK`) — earning your Chapter 04 certificate and unlocking the optional **48-hour 160D Phason Arena**!

---

## Before You Start: 6 Advanced Crypto Concepts in Plain English

| Term | Plain-English Analogy | Where Chapter 04 Uses It |
| --- | --- | --- |
| **4×16-QAM Modem Audio** | Like a classic dial-up modem playing **4 musical carrier tones at once**, packing 4 bits (1 hex nibble) into the phase & amplitude of each tone — plus an XOR parity tone so you know with 100% certainty when every byte decoded cleanly! | **Layer-0** ([launch broadcast](https://x.com/wedtm/status/2130806190971985959) audio burst) |
| **Sponge Construction (`Keccak-f[1600]`)** | A 200-byte cryptographic mixing bowl split into two zones: an open **Rate (`136B`)** where message bytes get XORed in, and a hidden **Capacity (`64B` "behind the mirror")** that must *never* be touched directly or the hash loses its security! | **Stratum I (`penrose.sock` / `mirror.rv64`)** |
| **Imaginary Quadratic Class Group (`Cl(Δ)`)** | A finite mathematical group built from triples $(a, b, c)$ with $b^2 - 4ac = \Delta < 0$. Nobody gives you the group's period lengths upfront — you discover its hidden wrap-around rules ("relations") by factoring smooth quadratic values into a 16×16 integer lattice! | **Stratum II (`torus.sock` / `torus.rv64`)** |
| **ML-KEM-768 Decapsulation Oracle** | NIST's post-quantum KEM (`CRYSTALS-Kyber`) hides 1,024 secret numbers $s_i \in \{-1, 0, +1\}$ inside noisy mod-$3329$ equations. Real ML-KEM hides decryption failures via Fujisaki–Okamoto re-encryption; if a raw endpoint leaks the inner 256-bit decrypted message $m'$, **8 crafted probes** read out the entire secret key! | **Stratum III (`relay.sock` / `relay-418.elf`)** |
| **Cut-and-Project ("Phason") Lattice** | How Penrose quasicrystals are made: slice a high-dimensional integer grid (`96D` or `160D`) into a physical "parallel" space and an orthogonal **"phason"** shadow space ($\Pi_\perp$), keeping only steps whose cumulative phason shadow stays inside a tight window $r_{\text{inner}}$. | **Stratum IV (`core.sock`)** & **160D Arena (`arena.sock`)** |
| **Hybrid Post-Quantum `age` (`mlkem768x25519`)** | Modern `age` v1.3+ combines post-quantum **ML-KEM-768** with classical **X25519** (via X-Wing KEM + HPKE) so an eavesdropper would have to break *both* lattice cryptography and Curve25519 to unwrap the encapsulated secret. | **Finale (`topdoor.sock`)** |

---

## Layer-0 — Teaser Extraction & Gate Knock (`/srv/ch04/stratum1/gate.notice`, `penrose.sock`)

![Ch04 Layer-0: Teaser Extraction and Gate Knock](images/02_layer0_qam.jpg)

When you first log into `bob@25519.ai`, `/srv/ch04/stratum1/` contains only `gate.notice`. To unlock the Stratum I artifacts, you must recover a 32-byte knock secret **`K_l0`** from the [Chapter 04 launch broadcast on X](https://x.com/wedtm/status/2130806190971985959), verify it offline against `/etc/edward/ch04/knock.commit`, and send a per-player HMAC knock token to `/run/edward/ch04/penrose.sock`.

### How the Launch Broadcast Encodes Everything
1. **Audio Spectrogram (`00:02.5–00:17.5`, `4.5–10.5 kHz`):** Plotting a narrow-band spectrogram of the opening shaft descent reveals crisp block text in the upper frequencies:
   ```text
   HOST 25519.ai  USER: (SB-12 MORSE)  KEY: CH02 + CH03
   K_LO (0:16) 0292 0783 ca2a 58a7 d780 e6b5 8ee5 b9db
   CH-B 4x16-QAM  30 BAUD  CARRIERS 1350 2100 2850 3600 HZ
   WAVE = REAL( SUM_c z_c TIMES EXP(2 PI i f_c t) )  SAMPLE RATE 48000 HZ
   SYNC (0:32) = BARKER13 TIMES (2+2i), THEN 2, 2i, -2, -2i, THEN SIGIL15
   MAP z(n) = SUM k=0..3 OF (2 BIT_k(n) - 1) TIMES EXP(2 PI i k / 5)
   FRAME z(n0), z(n1), z(n2), z(n0 XOR n1 XOR n2)  BYTE = 16 HI + LO
   COMMIT (0:16) 438b 7ebf 4b9f ed02
   ```
2. **Sub-Basement 12 Rack LED (`00:11.0–00:16.8`):** The red status LED on the server rack blinks clean Morse code (4-frame dots, 12-frame dashes): `-... --- -...` → **`BOB`** (`bob@25519.ai`).
3. **4×16-QAM Audio Burst (`00:55.96–01:02.79`):** During the 4-ring sigil animation (`1, 4, 8, 2` = 15 dots), 1,600-sample symbols (`48000 / 30 = 1600` samples/symbol) modulate 4 orthogonal carriers (`1350, 2100, 2850, 3600 Hz`, each an exact integer multiple of `30 Hz`!).
   - After locking onto the 32-symbol preamble (`BARKER13` + 4 cardinal phase pilots + `SIGIL15`) and correcting carrier phase, each symbol carries three 4-bit nibbles `n0, n1, n2` on carriers 0–2 and an XOR check nibble `n0 ^ n1 ^ n2` on carrier 3, mapped to the 16-point 5-fold constellation $z(n) = \sum_{k=0}^3 (2 \operatorname{bit}_k(n) - 1) e^{2\pi i k / 5}$.
   - All **173 frames decode with 0 parity errors**, yielding the second half of `K_l0` plus three operational riddles for Strata I–IV:
     ```text
     bob@25519.ai
     K_l0[16:32]=97514b8ee578ce06b84ad59ab8a09978
     Cross the seams without erasing what stands behind the mirror.
     Twelve steps circle forever; map the unseen periods and leap once.
     Shun the teapot's detour; every careless stride locks the fourth door.
     ```

### Offline Verification & Layer-0 Knock Recipe
Always verify `/etc/edward/ch04/anchor.sig` and `/etc/edward/ch04/knock.commit` against `/etc/edward/ch04/root.pub` first, check `K_l0` against `knock_commit`, and then derive your per-player `knock_token`:

```python
import hashlib, hmac
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PublicKey

# 1. Reassemble the 32-byte teaser secret K_l0 (raw bytes, NOT ASCII hex!)
K_L0_HEX = (
    "02920783ca2a58a7d780e6b58ee5b9db"  # Spectrogram K_LO (0:16)
    "97514b8ee578ce06b84ad59ab8a09978"  # 4x16-QAM   K_l0[16:32]
)
k_l0_raw32 = bytes.fromhex(K_L0_HEX)

# 2. Verify knock.commit offline (after checking its Ed25519 signature under root.pub
#    over b"endgame/ch04/knock-commit-file/v1\x00" + body_without_sig):
calc_commit = hashlib.sha256(b"endgame/ch04/knock-commit/v1\x00" + k_l0_raw32).hexdigest()
assert calc_commit == knock_commit_from_server, "K_l0 mismatch!"

# 3. Derive your per-player Layer-0 knock token:
HOST_FP = "SHA256:niVFnEro/QYRCM8SbdJSuZJ48G11hCmwJPodt5eks/0"
knock_msg = f"endgame/ch04/l0-knock/v1\x00{player_id}\x00{HOST_FP}".encode("utf-8")
knock_token = hmac.new(k_l0_raw32, knock_msg, hashlib.sha256).hexdigest()
```

Attach to `/run/edward/ch04/penrose.sock` inside an interactive `ssh -tt` session (`nc -U /run/edward/ch04/penrose.sock`) and send:
```text
OPEN <knock_token>
```
Once accepted (`l0_unlocked=1`), `/srv/ch04/stratum1/` unlocks permanently and future `OPEN` calls on `penrose.sock` work without repeating the token!

---

## Reusable Speedup: Fast `T = 45,000,000` Wesolowski VDF Helper

Before diving into Strata I–IV, build one fast **Wesolowski VDF** helper locally — you will use it **four times** (at the end of Stratum I, II, III, and IV)!

- Verify `/etc/edward/ch04/vdf-ufo.pub` offline under `/etc/edward/ch04/root.pub` (`endgame/ch04/vdf-ufo/v1\0<body>`) to extract the 2048-bit RSA unknown-order modulus `N_HEX`.
- Whenever a stratum accepts your primary solution (`CIRCUIT`, `JUMP`, `SUBMIT`, or Hop 4 `HOP`), it issues a challenge `(vdf_g, T)` with **`T = 45,000,000`** sequential squarings:
  1. Compute $y_{\text{raw}} = g^{2^T} \bmod N$, then canonicalize to the smaller residue: $y = \min(y_{\text{raw}}, N - y_{\text{raw}})$ (`512` lowercase hex chars).
  2. Derive the 128-bit challenge prime $\ell$ via `HashToPrime128` under domain tag **`endgame/ch04/vdf-prime/v1`**:
     ```python
     import hashlib

     def is_prime_mr12(n: int) -> bool:
         if n < 2:
             return False
         small = (2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37)
         for p in small:
             if n == p:
                 return True
             if n % p == 0:
                 return False
         d, s = n - 1, 0
         while d % 2 == 0:
             d //= 2
             s += 1
         for a in small:
             x = pow(a, d, n)
             if x == 1 or x == n - 1:
                 continue
             for _ in range(s - 1):
                 x = (x * x) % n
                 if x == n - 1:
                     break
             else:
                 return False
         return True

     def hash_to_prime128_ch04(g_hex: str, y_hex: str, T: int) -> int:
         base = f"endgame/ch04/vdf-prime/v1\x00{g_hex}\x00{y_hex}\x00{T}".encode("utf-8")
         ctr = 0
         while True:
             h = hashlib.sha256(base + b"\x00" + str(ctr).encode("ascii")).digest()
             cand = int.from_bytes(h[:16], "big") | (1 << 127) | 1
             if is_prime_mr12(cand):
                 return cand
             ctr += 1
     ```
  3. Compute the Wesolowski proof $\pi = g^{\lfloor 2^T / \ell \rfloor} \bmod N$ (`512` lowercase hex chars) and **verify offline before sending**:
     ```python
     assert (pow(pi, ell, N) * pow(g, pow(2, T, ell), N)) % N in (y, N - y)
     ```

> **Performance tip (`15 minutes` → `~35 seconds`):** Pure Python `pow`/squaring takes ~15 minutes for `45,000,000` 2048-bit squarings, whereas a tiny C program linked against **GMP** (`clang -O3 vdf_solve.c -lgmp -o vdf_solve`, using 4-bit windowed long division in the exponent — or checkpointing $g^{2^{k \cdot B}} \bmod N$ every $B = 100{,}000$ squarings during `eval` so `prove` finishes in **< 0.2 seconds**!) clears each stratum's VDF in ~35–40 seconds. Also note that `STATUS` saves `pending_vdf_g`, so even if your SSH connection drops while crunching, you can open a fresh session and submit `STEP "VDF <y_512hex> <pi_512hex>" <mac>` (`COST=0` on success)!

---

## Stratum I — Penrose (`/srv/ch04/stratum1`, `penrose.sock`)

![Ch04 Stratum I: Crossing the Seams Behind the Mirror](images/03_stratum1_penrose.jpg)

### Files, Anchor Verification, & The Rogue Decoy
Pull `/srv/ch04/stratum1/` (`anchor.sig`, `instance.bin`, `mirror.rv64`, `sample.trace`, `mirror-unblinded.trace`):
- Verify `anchor.sig` (`endgame/ch04/stratum1/anchor/v1\0<player_id>\0<epoch>\0<instance_sha256>\0<binary_sha256>`) and `instance.bin`'s signature under `/etc/edward/ch04/root.pub`.
- **Trap alert (`mirror-unblinded.trace`):** Always check trace signatures! `mirror-unblinded.trace` is signed by a rogue key (not `root.pub`). Submitting decoy bytecode carries a **double budget penalty** (`2` units instead of `1`, and `PENROSE(1)` warns that **2 decoy submissions hard-lock the act immediately**!).

### Reversing `mirror.rv64` (The Keccak Sponge VM)
`mirror.rv64` is a compact, stripped 64-bit RISC-V (`RV64IM`) statically linked Linux binary. Disassembling its jump table reveals a custom **10-opcode sponge circuit VM** operating on a **200-byte `Keccak-f[1600]` state** (`state[0..199]`), a 32-byte key (`key[0..31]`), a 4,096-byte message split into **128 chunks of 32 bytes** (`msg[0..127][0..31]`), and 32-byte output registers (`reg[0..7]`):

| Opcode | Format | Operation |
| :---: | --- | --- |
| `0x01` | `01 <chunk> <soff> <len> <coff>` | `XOR_MSG`: `state[soff .. soff+len] ^= msg[chunk][coff .. coff+len]` |
| `0x02` | `02 <soff> <len> <koff>` | `XOR_KEY`: `state[soff .. soff+len] ^= key[koff .. koff+len]` |
| `0x03` | `03 <soff> <imm8>` | `XOR_IMM`: `state[soff] ^= imm8` (domain/padding bits) |
| `0x04` | `04` | `PERM_P`: Apply `Keccak-f[1600]` forward permutation |
| `0x08` | `08 <reg> <soff>` | `LOAD_REG`: `reg[reg] = state[soff .. soff+32]` |
| `0x0a` | `0a <reg>` | `OUT`: Emit 32-byte digest from `reg[reg]` |

*(Opcodes `0x05..0x07, 0x09` provide `PERM_PINV`, `COMP_C`, `XOR_REG`, and `REG_XOR`, which aren't even needed for the clean sponge solution!)*

Now compare the two trace files against the VM's hard constraints — and re-read the first QAM riddle (*"Cross the seams without erasing what stands behind the mirror"*):
1. **Why `sample.trace` fails (`ERR 2` — 34 permutations > 32 limit):**
   `sample.trace` absorbs `key` (`PERM_P #1`), then absorbs only **4 whole 32-byte chunks (`128` bytes)** per permutation (`128 / 4 = 32` calls → `PERM_P #33`), then pads (`0x06` / `0x80`) and runs `PERM_P #34`. Because `mirror.rv64` enforces a strict cap of **at most 32 `PERM_P` calls**, `34` calls fails!
2. **Why `mirror-unblinded.trace` fails (`ERR 3` — erases what stands behind the mirror!):**
   `mirror-unblinded.trace` squeezes down to 21 permutations by XORing message bytes across `state[0..199]` — trampling `state[136..199]`, the **64-byte SHA3-256 capacity** ("what stands behind the mirror")!
3. **The Winning Insight (`136`-byte Rate Across 32-byte Chunk Seams = Exactly 32 Calls!):**
   Standard SHA3-256 over `Keccak-f[1600]` has a **136-byte rate** (`state[0..135]`) and a **64-byte capacity** (`state[136..199]`). Look at Opcode `0x01` (`XOR_MSG`): it has both a chunk offset `coff` and a slice length `len`! That lets you **cross the 32-byte chunk seams** (`32 + 32 + 32 + 32 + 8 = 136` bytes on call #2, starting chunk 4 at `coff = 8` on call #3, and so on):
   - **Call #1:** `XOR_KEY` (`32B`) + `PERM_P` (`1` call).
   - **Calls #2–#31:** Absorb `30 × 136 = 4,080` message bytes into `state[0..135]` (`30` `PERM_P` calls), leaving the final **`4096 - 4080 = 16` bytes** sitting cleanly in `state[0..15]`.
   - **Call #32:** Apply standard SHA-3 padding right after byte 15 (`state[16] ^= 0x06` and `state[135] ^= 0x80`), run `PERM_P` (#32!), `LOAD_REG 0`, and `OUT 0`!

### Complete Bytecode Generator (401 Bytes / 802 Hex Chars)
```python
def build_stratum1_circuit() -> str:
    bc = bytearray()
    # 1. Key-first blinding: state[0..32] ^= key[0..32], then PERM_P (#1)
    bc += bytes([0x02, 0, 32, 0])
    bc += bytes([0x04])

    # 2. Absorb all 4,096 message bytes at full 136-byte rate across 32B chunk seams
    pos = 0
    soff = 0
    while pos < 4096:
        chunk = pos >> 5       # 0..127
        coff = pos & 31        # 0..31
        take = min(32 - coff, 136 - soff, 4096 - pos)
        bc += bytes([0x01, chunk, soff, take, coff])
        pos += take
        soff += take
        if soff == 136:
            bc += bytes([0x04])  # PERM_P (#2..#31)
            soff = 0

    # 3. Final 16 message bytes are in state[0..15]; pad rate[0..135] & squeeze (#32)
    assert soff == 16
    bc += bytes([0x03, 16, 0x06])
    bc += bytes([0x03, 135, 0x80])
    bc += bytes([0x04])          # PERM_P (#32 — exact limit!)
    bc += bytes([0x08, 0, 0])    # LOAD_REG reg[0] = state[0..32]
    bc += bytes([0x0A, 0])       # OUT reg[0]
    return bc.hex()
```

Verify offline by feeding `"M1R4" + bytes.fromhex(epoch_tag_hex) + key32 + msg4096 + struct.pack("<H", len(bc)) + bc` into `mirror.rv64` (via `qemu-riscv64` or a 90-line Python `RV64IM` emulator) and confirming exit code `0`. Then:
1. Send `STEP "CIRCUIT <bytecode_hex>" <mac>` to `penrose.sock` → `OK CIRCUIT-ACCEPTED vdf_g=<512hex>`.
2. Compute `(y_512hex, pi_512hex)` for `T = 45,000,000` and send `STEP "VDF <y_512hex> <pi_512hex>" <mac>` → **`OK vdf-verified`**! Save your Stratum I receipt and download `/srv/ch04/stratum1/hints_1.bin`.

---

## Stratum II — Torus (`/srv/ch04/stratum2`, `torus.sock`)

![Ch04 Strata II & III: Class-Group Leap and ML-KEM-768 Oracle](images/04_stratum2_3_torus_relay.jpg)

### Files, Anchor Verification, & The 12-Step Decoy
Pull `/srv/ch04/stratum2/` (`anchor.sig`, `instance.bin`, `torus.rv64`, `walk.trace`, `cycle-12.trace`):
- Verify `anchor.sig` and `instance.bin` against `/etc/edward/ch04/root.pub`.
- **Trap alert (`cycle-12.trace`):** `cycle-12.trace` (`note: "cycle-12-escape-jump"`) is signed by a **rogue key**! Just as the second QAM riddle warned — *"Twelve steps circle forever; map the unseen periods and leap once"* — submitting `cycle-12.trace`'s fake jump vector triggers a decoy budget penalty.

### What `torus.rv64` & `instance.bin` Ask You to Solve
`instance.bin` gives you a ~140-bit negative fundamental discriminant $\Delta < 0$ (`delta`), **16 small split primes** `primes = [5, 11, 13, 17, 19, 23, 29, 43, 67, 71, 73, 89, 97, 113, 139, 149]` corresponding to 16 reduced binary quadratic form generators $g_1, \dots, g_{16} \in \mathcal{Cl}(\Delta)$, and a target reduced form $T = (a_T, b_T, c_T)$.

Reversing `torus.rv64` shows the exact verification check on `STEP JUMP <e_1,...,e_16>`: you must supply 16 comma-separated signed integers $e = (e_1, \dots, e_{16})$ such that:
$$\prod_{i=1}^{16} g_i^{e_i} = T \quad \text{in } \mathcal{Cl}(\Delta), \qquad \|e\|_2^2 = \sum_{i=1}^{16} e_i^2 \le 784, \qquad \|e\|_1 = \sum_{i=1}^{16} |e_i| \le 112.$$

### Step-by-Step Recipe (Subexponential Relation Sieve + 17D BKZ CVP)
Because $|\Delta| \approx 2^{140}$ has class number $|\mathcal{Cl}(\Delta)| \sim \sqrt{|\Delta|} \approx 2^{70}$, baby-step/giant-step ($2^{35}$ steps) is too slow — whereas **index-calculus relation sieving** (Hafner–McCurley / MPQS style) solves a 140-bit class group on a laptop in **~15 seconds**!

1. **Build an Extended Factor Base (`B ≈ 125–135` split primes):**
   Take the 16 required primes as indices `0..15`, and append all primes $p \le 1700$ with Kronecker symbol $\left(\frac{\Delta}{p}\right) = 1$, picking canonical square roots $b_p \equiv \Delta \pmod 2$ with $b_p^2 \equiv \Delta \pmod{4p}$ so each prime ideal is the reduced form $\mathfrak{p} = \operatorname{reduce}(p, b_p, (b_p^2 - \Delta)/(4p))$.
2. **Sieve ~280–320 Smooth Class-Group Relations (C + GMP):**
   - Pick `A` as a product of 4–5 medium factor-base primes so $A \approx \sqrt{|\Delta|/2} / M \approx 2^{58}$ (keeping $|Q(x)|$ around **78 bits** over a tiny sieve interval $x \in [-64, 64]$!).
   - Construct $B$ via CRT from $B^2 \equiv \Delta \pmod{4A}$, set $C = (B^2 - \Delta)/(4A)$, and factor $Q(x) = A x^2 + B x + C$ over your factor base. Every smooth $Q(x)$ yields an **exact identity relation** $\prod_{j=1}^{B} \mathfrak{p}_j^{r_j} = 1_{\mathcal{Cl}(\Delta)}$! *(Double-check root sign conventions by asserting `qfb_prod(gens, r) == ident` on your first 5 relations!)*
   - Similarly, multiply $T$ by random small products of $g_1 \dots g_{16}$ until the resulting form's $a$-coefficient factors completely over your factor base — giving one target relation expressing $T$ over $\mathfrak{p}_1 \dots \mathfrak{p}_B$.
3. **Eliminate Auxiliary Primes (`17..B`) via Integer HNF → The $16 \times 16$ Period Lattice $L_{16}$:**
   Run integer Hermite Normal Form (HNF) elimination on columns `16..B-1` so those auxiliary exponents cancel to `0`. You are left with:
   - A full-rank **$16 \times 16$ integer relation lattice $L_{16}$** where every row $v \in L_{16}$ satisfies $\prod_{i=1}^{16} g_i^{v_i} = 1_{\mathcal{Cl}(\Delta)}$ (literally *"the unseen periods"* of the 16 torus generators!), and
   - One raw exponent vector $e_{\text{raw}} \in \mathbb{Z}^{16}$ (with giant entries) satisfying $\prod_{i=1}^{16} g_i^{e_{\text{raw},i}} = T$.
4. **Shrink $e_{\text{raw}}$ via 17D Kannan Embedding + BKZ:**
   Any $e = e_{\text{raw}} - v$ with $v \in L_{16}$ lands on the exact same target $T$! Build the tiny $17 \times 17$ Kannan embedding matrix:
   $$K_W = \begin{bmatrix} L_{16} & 0 \\ e_{\text{raw}} & W \end{bmatrix} \quad (W \in \{1, 2, 5, 10, 15\})$$
   and run `BKZ-17` (`fplll -a bkz -b 17` or `fpylll`). Extract the row ending in $\pm W$: its first 16 entries give a short vector $e$ typically around **`||e||_2^2 ≈ 420–480 <= 784`** and **`||e||_1 ≈ 70–80 <= 112`**!
5. **Verify 100% Offline & Submit:**
   Assert `qfb_prod(gens[:16], e) == T`, `sum(x*x for x in e) <= 784`, and `sum(abs(x) for x in e) <= 112` offline, then:
   - Send `STEP "JUMP <e_1,...,e_16>" <mac>` to `torus.sock` → `OK JUMP-ACCEPTED vdf_g=<512hex>`.
   - Compute and submit `STEP "VDF <y_512hex> <pi_512hex>" <mac>` (`T = 45,000,000`) → **`OK vdf-verified`**! Save your Stratum II receipt and download `/srv/ch04/stratum2/hints_2.bin`.

---

## Stratum III — Relay (`/srv/ch04/stratum3`, `relay.sock`)

### Files, Anchor Verification, & The HTTP 418 Teapot Trap
Pull `/srv/ch04/stratum3/` (`anchor.sig`, `instance.bin`, `relay-418.elf`, `relay-200.trace`, `failover-418.trace`, `legacy-anchor.sig`):
- Verify `anchor.sig` (`endgame/ch04/stratum3/anchor/v1\0<player_id>\0<epoch>\0<instance_sha256>\0<binary_sha256>\0<relay_200_trace_sha256>`) under `/etc/edward/ch04/root.pub`.
- **Shun the Teapot's Detour!** Remember the CRT monitor in the [Chapter 04 launch broadcast](https://x.com/wedtm/status/2130806190971985959) (`POST /relay 418/200`) and the third QAM riddle (*"Shun the teapot's detour"*):
  - `legacy-anchor.sig` and `failover-418.trace` (`note: "sub-basement-12-failover-teapot"`, `endpoint: "STEP PROBE418"`, HTTP `418` *I'm a teapot*) are signed by an **untrusted rogue key**!
  - Never call `STEP PROBE418` — as `RELAY(1)` warns, unanchored failover endpoints charge **double decoy penalties** against your `12`-unit epoch budget. Use **only** the root-anchored **`STEP PROBE <ct_b64>`** verb from `relay-200.trace`!

### Reversing `relay-418.elf` (Raw ML-KEM K-PKE Decryption Oracle)
Disassembling `relay-418.elf` (`objdump -d`, just ~1.6 KB of `.text`!) reveals everything:
- The module dimension is **$k = 4$** over the standard ML-KEM ring $R_q = \mathbb{Z}_{3329}[X]/(X^{256} + 1)$ ($q = 0\text{xd01} = 3329$, NTT root $\zeta = 17$).
- Each ciphertext `ct_b64` decodes to **1,408 bytes**:
  - `u` (`1,280` bytes = $4 \times 320$ bytes): four polynomials with **10-bit** compressed coefficients, decompressed via $u = \lfloor (3329 \cdot u_{\text{raw}} + 512) / 1024 \rfloor$.
  - `v` (`128` bytes): one polynomial with **4-bit** compressed coefficients (low nibble = even index, high nibble = odd index), decompressed via $v = \lfloor (3329 \cdot v_{\text{raw}} + 8) / 16 \rfloor$.
- **The Fatal Implementation Bug:** Instead of running ML-KEM's Fujisaki–Okamoto CCA check (re-encrypting $m'$ to reject malformed ciphertexts), `STEP PROBE <ct_b64>` runs **raw `K-PKE.Decrypt`** — computing $w = v - \operatorname{INTT}(\hat{s}^T \circ \operatorname{NTT}(u)) \bmod 3329$, rounding each of the 256 coefficients to 1 bit (`1` if centered close to $q/2$, `0` if close to $0$), and returning **`m=<64hex>`** (256 bits) directly!
- Better yet, the assembly shows the secret key $s = (s_0, s_1, s_2, s_3)$ has **strictly ternary coefficients $s_j[i] \in \{-1, 0, +1\}$**, and `STEP SUBMIT <packed_hex>` expects all $4 \times 256 = 1{,}024$ coefficients packed at **2 bits per coefficient** (`0 -> 0b00`, `+1 -> 0b01`, `-1 -> 0b11`, LSB-first within each byte = `256` bytes = `512` hex chars)!

### Recovering All 1,024 Secret Coefficients in Just 8 Probes!
You have a `12`-unit budget on `relay.sock` (`8` probes + `1` `SUBMIT` = **`9` units**, leaving `3/12` headroom!). The trick is choosing $u$ so that polynomial multiplication collapses into **pure scalar multiplication**:

Set polynomial $u_j$ to a **constant polynomial** with only degree-0 nonzero (`u_j[0] = 300`, decompressing to $d = 975$, and every other coefficient across all four $u$ polynomials equal to `0`). In $R_q$, multiplying $s_j(X)$ by the constant $975$ simply scales every coefficient independently: $w[i] \equiv v[i] - 975 \cdot s_j[i] \pmod{3329}$, with **zero cross-talk** between coefficients!

Now send **two probes** for each secret polynomial $j \in \{0, 1, 2, 3\}$ (`2 × 4 = 8` probes total):
- **Probe A (`u_raw = 300`, constant `v_raw = 2` → $v = 416$):**
  - If $s_j[i] = -1$: $w[i] = 416 + 975 = 1391 \in [833, 2496]$ → **`bitA = 1`**
  - If $s_j[i] = 0$: $w[i] = 416$ → **`bitA = 0`**
  - If $s_j[i] = +1$: $w[i] = 416 - 975 \equiv 2770$ → **`bitA = 0`**
- **Probe B (`u_raw = 300`, constant `v_raw = 14` → $v = 2913$):**
  - If $s_j[i] = +1$: $w[i] = 2913 - 975 = 1938 \in [833, 2496]$ → **`bitB = 1`**
  - If $s_j[i] = 0$: $w[i] = 2913$ → **`bitB = 0`**
  - If $s_j[i] = -1$: $w[i] = 2913 + 975 \equiv 559$ → **`bitB = 0`**

Every single threshold sits **$> 270$ units away** from the rounding boundaries (`833` and `2496`), so there is zero noise or boundary ambiguity — and `(bitA, bitB) == (1, 1)` is impossible, giving you a built-in sanity check on all 1,024 coefficients!

```python
import base64

def make_probe_b64(poly_idx: int, u_raw: int, v_raw: int) -> str:
    """Build a 1,408-byte ciphertext with u_{poly_idx}(X) = const(u_raw) and v(X) = const(v_raw)."""
    u = bytearray(4 * 320)
    off = poly_idx * 320
    u[off] = u_raw & 0xFF
    u[off + 1] = (u_raw >> 8) & 0x03
    v_byte = ((v_raw & 0x0F) << 4) | (v_raw & 0x0F)
    ct = bytes(u) + bytes([v_byte] * 128)
    assert len(ct) == 1408
    return base64.b64encode(ct).decode("ascii")

def decode_and_pack_secret(probe_pairs: list[tuple[bytes, bytes]]) -> tuple[list[list[int]], str]:
    """Decode 4 (mA_32bytes, mB_32bytes) pairs into s_polys and 512-hex packed submission."""
    s_polys = []
    packed = bytearray(256)
    for j, (mA, mB) in enumerate(probe_pairs):
        poly = []
        for i in range(256):
            bitA = (mA[i >> 3] >> (i & 7)) & 1
            bitB = (mB[i >> 3] >> (i & 7)) & 1
            assert not (bitA == 1 and bitB == 1), f"Impossible bit pair at ({j}, {i})"
            coeff = -1 if bitA else (1 if bitB else 0)
            poly.append(coeff)
            idx = j * 256 + i
            code = 0 if coeff == 0 else (1 if coeff == 1 else 3)
            packed[idx >> 2] |= code << (2 * (idx & 3))
        s_polys.append(poly)
    return s_polys, packed.hex()
```

**Crucial offline check before `SUBMIT`:** Load `A_kem` and `t_kem` from `instance.bin`, compute $e = t_{\text{kem}} - A_{\text{kem}} \cdot s \pmod{3329}$ (centering residues into $[-1664, 1664]$), and assert $\max |e| \le 3$! Once verified:
1. Send `STEP "SUBMIT <packed_512hex>" <mac>` → `OK SUBMIT-ACCEPTED vdf_g=<512hex>`.
2. Compute and submit `STEP "VDF <y_512hex> <pi_512hex>" <mac>` (`T = 45,000,000`) → **`OK vdf-verified`**! Save your Stratum III receipt and download `/srv/ch04/stratum3/hints_3.bin`.

---

## Stratum IV — Core (`/srv/ch04/stratum4`, `core.sock`)

![Ch04 Stratum IV: 96D Cut-and-Project Phason Traversal](images/05_stratum4_core.jpg)

### Files, Anchor Verification, & The Rogue 13th Hint
Pull `/srv/ch04/stratum4/` (`anchor.sig`, `core.meta`, `projection.bin`, `unweighted-hint.bin`) alongside your three unlocked hint files (`hints_1.bin`, `hints_2.bin`, `hints_3.bin`):
- Verify `anchor.sig`, `core.meta` (`endgame/ch04/s4/meta/v1\0...`), `projection.bin`, and `hints_{1..3}.bin` under `/etc/edward/ch04/root.pub`.
- **Trap alert (`unweighted-hint.bin`):** `hints_1.bin`, `hints_2.bin`, and `hints_3.bin` give **12 authentic weight-2 hint vectors** (`indices 1..12`, matching `ambient_dim - core_dim = 96 - 84 = 12`). `unweighted-hint.bin` (`hint_index: 13`) is signed by a **rogue key** — discard it immediately!

### Understanding the 96D Quasicrystal Traversal
`core.meta` and `projection.bin` define a **96-dimensional Penrose cut-and-project lattice** over prime modulus $q = 1048583$:
- **`projection.bin`** holds a $24 \times 96$ signed `int8` orthogonal projection matrix $P$ (`p_perp_b64`) satisfying $P P^T = d_q I_{24}$ ($d_q = 9792$). For any integer step $\delta \in \mathbb{Z}^{96}$, its shadow in the 24-dimensional **perpendicular ("phason") space** has Euclidean length:
  $$\|\Pi_\perp(\delta)\|_2 = \frac{\|P \delta\|_2}{\sqrt{d_q}}.$$
- Calling `OPEN` on `core.sock` starts a **4-hop sequential traversal** (`hop = 1, 2, 3, 4`), disclosing one 48-element syndrome vector `y` (`base64` of `<48i` mod $q$) at a time (plus 12 inner-product hints `c`).
- **The Hidden Cumulative Drift Trap (*"every careless stride locks the fourth door"*):**
  On each hop $t \in \{1, 2, 3, 4\}$, you submit `STEP "HOP <t> <delta_b64>" <mac>` (`base64` of `<96i`). For the hop to pass — and for Hop 4 not to fail and rotate your traversal state! — your step $\delta^{(t)} \in \mathbb{Z}^{96}$ must satisfy **all three bounds simultaneously**:
  1. **Parity congruence:** $H_1 \delta^{(t)} \equiv y^{(t)} \pmod q$
  2. **Ambient stride radius:** $\|\delta^{(t)}\|_2 < r_{\text{outer}}$
  3. **Both single-hop AND cumulative phason window:**
     $$\frac{\|P \delta^{(t)}\|_2}{\sqrt{d_q}} < r_{\text{inner}} \qquad \text{AND} \qquad \frac{\left\|\sum_{j=1}^{t} P \delta^{(j)}\right\|_2}{\sqrt{d_q}} < r_{\text{inner}}!$$
  If you solve each hop greedily in isolation ($P \delta^{(t)} \approx 0$), random residual phason errors accumulate like a 24D random walk ($\sim \sqrt{4}$ larger by Hop 4!) and breach $r_{\text{inner}}$ on the fourth door. Instead, track your accumulated phason vector $P_{\text{acc}} = \sum_{j < t} P \delta^{(j)}$ and **aim each hop at $P \delta^{(t)} \approx -P_{\text{acc}}$** so every stride actively cancels the previous hop's drift!

### Step-by-Step Recipe (Pre-Reduce Once Offline, Clear All 4 Hops in < 1 Second!)
1. **Recover the Exact $48 \times 96$ Parity Matrix $H_1$ via Free `STEP OBSERVE`:**
   - Open a session on `core.sock` and call `STEP OBSERVE` **7–8 times** (`COST=0` — completely free, up to 24 probes per session!), then `CLOSE`.
   - Each `OBSERVE` returns `rows_b64` (`8 × 96` little-endian `int32`s) drawn from the homogeneous lattice $\Lambda_q = \{ v \in \mathbb{Z}^{96} : H_1 v \equiv 0 \pmod q \}$.
   - Run Gaussian elimination (`RREF mod q`) on `[r[48:] + r[:48] for r in rows]` (`64` rows have full rank `48` mod $q$!). The reduced right half gives the exact $48 \times 48$ matrix $A^T \bmod q$ such that $H_1 = [I_{48} \mid -A] \bmod q$, and an explicit $96 \times 96$ basis $B_{96}$ of $\Lambda_q$:
     - Rows `0..47`: $q \cdot e_j$ ($j = 0..47$)
     - Rows `48..95`: $[A^T_i \mid e_i]$ ($i = 0..47$)
2. **Pre-Reduce the Dual-Weighted Basis Offline (`BKZ-30`):**
   Stack the ambient coordinates (weight $M = 100$) alongside the 24 phason coordinates (weight $W = 1000$) into a $96 \times 120$ integer matrix:
   $$B_{\text{weighted}} = \begin{bmatrix} M \cdot B_{96} & W \cdot (B_{96} P^T) \end{bmatrix}$$
   and run **`BKZ-30`** once offline (`fplll -a bkz -b 30`, takes ~35 seconds). Because $H_1$ is fixed for your epoch, you only do this **once** before opening your live traversal session! *(Optional: you can also fold in the 12 exact inner-product equations $\langle h_i, \delta \rangle = c_i$ from `hints_{1..3}.bin` to project into the 84D core subspace, though `BKZ-30` on `B_weighted` already produces vectors way inside both `r_outer` and `r_inner`!)*
3. **Run All 4 Drift-Canceling Hops Live (`~0.2s` per hop):**
   For each hop $t = 1..4$ with syndrome $y^{(t)} \in \mathbb{Z}^{48}$, start from the trivial lift $z_0 = [y^{(t)}, 0_{48}] \in \mathbb{Z}^{96}$ (which already satisfies $H_1 z_0 \equiv y^{(t)} \pmod q$) and build the weighted CVP target:
   $$\text{target}_t = \bigl[\, M z_0 \;\big|\; W (P z_0 + P_{\text{acc}}) \,\bigr] \in \mathbb{Z}^{120}.$$
   Use randomized Babai nearest-plane reduction (plus greedy $\pm 1$ basis-row polishing, or a quick `BKZ-25` Kannan step) against your pre-reduced `B_red` to find a lattice vector $[M v \mid W P v]$ close to $\text{target}_t$. Set $\delta^{(t)} = z_0 - v$:
   - Automatically $H_1 \delta^{(t)} \equiv H_1 z_0 - 0 \equiv y^{(t)} \pmod q$!
   - And $P \delta^{(t)} = P z_0 - P v \approx -P_{\text{acc}}$, pulling $P_{\text{acc}} \leftarrow P_{\text{acc}} + P \delta^{(t)}$ right back near zero!
4. **Verify Offline & Seal Stratum IV:**
   Assert all 48 modular equations and all 3 Euclidean bounds (`n_out < r_outer`, `n_in < r_inner`, `n_cum < r_inner`) before sending each `STEP "HOP <t> <delta_b64>" <mac>`. On Hop 4 acceptance, the server returns `vdf_g` and `vdf_T=45000000` — submit `STEP "VDF <y_512hex> <pi_512hex>" <mac>` to unlock **`/srv/ch04/stratum4/traversal.seal`** (`r4_receipt`) and **`/srv/ch04/topdoor/`**!

---

## Finale (`topdoor.sock`) & The 160D Phason Arena (`arena.sock`)

![Ch04 Topdoor Finale vs. 160D Phason Arena](images/06_topdoor_arena.jpg)

### Part A: Clearing the Topdoor Finale (Hybrid Post-Quantum `age` Handshake)

At the top of the Penrose Steps, Bob finally completes the post-quantum handshake.

1. **Verify `traversal.seal` and `topdoor/anchor.sig`:**
   - Verify `/srv/ch04/stratum4/traversal.seal` (`endgame/ch04/s4/seal/v1\0<player_id>\0<epoch>\0<receipt>`) and `/srv/ch04/topdoor/anchor.sig` (`endgame/ch04/topdoor/anchor/v1\0<body>`) against `/etc/edward/ch04/root.pub`.
   - Read `/srv/ch04/topdoor/topdoor.notice` and verify its SHA-256 matches `notice_sha256` in `anchor.sig` (and `/srv/ch04/topdoor/cert.pub` matches `cert_pub_sha256`).
2. **Generate & Back Up Your Hybrid Post-Quantum `age` Keypair (`age1pq1...`):**
   Install `age` v1.3+ (`brew install age` on macOS) and generate a hybrid **`ML-KEM-768 + X25519`** keypair with `-pq`:
   ```bash
   mkdir -p ~/.config/age && chmod 700 ~/.config/age
   age-keygen -pq -o ~/.config/age/zailgo-ch04-pq.key
   chmod 600 ~/.config/age/zailgo-ch04-pq.key
   age-keygen -y ~/.config/age/zailgo-ch04-pq.key
   ```
   Back up `~/.config/age/zailgo-ch04-pq.key` alongside `~/.ssh/id_ed25519` — your Chapter 04 completion certificate permanently records its `recipient_sha256`!
3. **Execute `OPEN` → `STEP BIND` → `age -d` → `STEP UNLOCK` in One Live Session:**
   - **`STEP BIND <age1pq1...>` (`COST=0`):** Send your 1,959-character `age1pq1...` public recipient string. The server replies with two lines:
     ```text
     ROUND=1 DIGEST=<bind_reply_digest_64hex> BUDGET=6/6 COST=0 NEXT_COST=1
     OK BOUND recipient_sha256=<64hex> age_ct_b64=<base64>
     ```
     - Sanity-check that `bind_reply_digest == SHA-256("endgame/ch04/reply/v1\0" || nonce || "\01\0" || ok_bound_line)`.
   - **Decrypt `age_ct_b64`:** Base64-decode `age_ct_b64` (a 1,724-byte standard `age` `mlkem768x25519` ciphertext) and pipe it through `age -d -i ~/.config/age/zailgo-ch04-pq.key`. Strip the trailing `\n` to recover the 64-lowercase-hex secret **`K_door`**, and hex-decode it into **32 raw bytes** (`K_door_raw32 = bytes.fromhex(K_door)`).
   - **Derive `<proof_64hex>` (`HMAC-SHA256` over the 6-field `topdoor.notice` transcript):**
     ```python
     import base64, hashlib, hmac, subprocess

     def compute_topdoor_unlock_proof(
         key_path: str,
         age_ct_b64: str,
         player_id: str,
         epoch: str,
         r4_receipt: str,
         recipient_sha256: str,
         bind_reply_digest: str,
     ) -> str:
         ct_bytes = base64.b64decode(age_ct_b64)
         pt = subprocess.check_output(["age", "-d", "-i", key_path], input=ct_bytes)
         k_door_hex = pt.decode("ascii").strip()
         assert len(k_door_hex) == 64
         k_door_raw32 = bytes.fromhex(k_door_hex)  # 32 raw bytes, NOT ASCII hex!

         transcript = "\x00".join([
             "endgame/ch04/topdoor/unlock/v1",
             player_id,
             str(epoch),         # decimal string from topdoor OPEN, e.g. "0"
             r4_receipt,         # Stratum IV receipt from traversal.seal
             recipient_sha256,   # returned by OK BOUND
             bind_reply_digest,  # DIGEST= from the OK BOUND reply header
         ]).encode("utf-8")

         return hmac.new(k_door_raw32, transcript, hashlib.sha256).hexdigest()
     ```
   - Send `STEP "UNLOCK <proof_64hex>" <mac>` (`ROUND=2`) → **`OK completion`**!
4. **Verify Your Certificate & Run `HALL OPT-IN`:**
   - `STATUS` now replays `cert_body` (hex-encoded NUL-separated `endgame/ch04/cert/v1` record binding your Chapter 03 certificate hash, `player_id`, Stratum III & IV receipts, PQ `recipient_sha256`, and timestamp) and `cert_sig` — verify `cert_sig` offline under `/srv/ch04/topdoor/cert.pub`!
   - Open a **fresh post-completion `OPEN`** on `topdoor.sock` and send `STEP "HALL OPT-IN" <mac>` → **`OK opted_in=1`**!

---

### Part B: Bonus — Understanding the 160D Phason Arena (`/run/edward/ch04/arena.sock`)

Just like Chapter 03's 40D Finale unlocked a trapdoor-free 140D CVP Arena, clearing Chapter 04 unlocks `/srv/ch04/arena/` (`anchor.sig`, `arena.meta`, `arena.bin`) and `/run/edward/ch04/arena.sock` during the 48-hour Arena window:

- **What it is:** Stratum IV's quasicrystal cut-and-project traversal scaled up from 96D to **160 dimensions** — with **zero hints**:
  - `dim = 160` (`parallel_dim = 120`, `phason_dim = 40`)
  - `parity_eqs = 80` modulo $q = 1048583$ (`d_q = 16320`, `hops = 4`, phason weight $\lambda = 64$, `max_coord = 2^30`)
- **Objective:** Submit a valid 4-hop 160D trajectory via `STEP "SUBMIT <payload_b64>" <mac>` on `arena.sock` that minimizes the combined 4-hop ambient + $\lambda$-weighted phason energy (`best_energy` in `STATUS`). There is **no budget lock or burn-reset** on `arena.sock` — you can refine and resubmit improvements throughout the 48-hour window!
- **How to attack it:**
  1. **Verify `anchor.sig` and `arena.meta` under `/etc/edward/ch04/root.pub`** first, and do all final modular parity checks and energy scoring in **exact Python big integers**.
  2. **Baseline entry:** Construct the $160 \times 200$ dual-weighted basis stacking the 160D $q$-ary parity lattice alongside the $\sqrt{\lambda / d_q}$-weighted 40D phason projection rows, run progressive **LLL → BKZ (`b = 20 → 36 → 48`)**, and solve the 4 sequential syndromes with drift-canceling randomized Babai + multi-pair coordinate polishing.
  3. **Leaderboard optimization:** Couple the 4 hops jointly (or optimize split phason intermediate targets $p_1, p_2, p_3$ via dynamic programming / `G6K` progressive sieving) so both individual step lengths and cumulative phason excursions balance optimally under $\lambda = 64$.

---

## "Don't Get Locked Out" — Chapter 4 Safety Checklist

1. **Use `endgame/ch04/...` everywhere** and always connect with an interactive PTY (`ssh -tt -i ~/.ssh/id_ed25519 bob@25519.ai`).
2. **Verify every file against `/etc/edward/ch04/root.pub` before touching a socket!** Every stratum plants a rogue-signed decoy that costs **double budget** (or instant hard-lock):
   - Stratum I: ignore `mirror-unblinded.trace`
   - Stratum II: ignore `cycle-12.trace`
   - Stratum III: ignore `legacy-anchor.sig`, `failover-418.trace`, and **never call `STEP PROBE418`**
   - Stratum IV: ignore `unweighted-hint.bin` (`hint_index: 13`)
3. **Layer-0 (`penrose.sock`):** Pass `K_l0` as **32 raw bytes** (`bytes.fromhex(K_L0_HEX)`) to both `knock-commit/v1` and `HMAC-SHA256` (`l0-knock/v1`), and assert `knock-commit/v1` matches `/etc/edward/ch04/knock.commit` offline before knocking.
4. **Strata I–IV VDFs (`T = 45,000,000`):** Always canonicalize $y = \min(y_{\text{raw}}, N - y_{\text{raw}})$, use domain tag `endgame/ch04/vdf-prime/v1`, and verify `pow(pi, ell, N) * pow(g, pow(2, T, ell), N) % N in (y, N - y)` offline before sending `STEP VDF`.
5. **Stratum III (`relay.sock`):** Verify your recovered 1,024 ternary coefficients against $(A_{\text{kem}}, t_{\text{kem}})$ in `instance.bin` ($\max |t - A s| \le 3$) *before* spending a `STEP SUBMIT` turn.
6. **Stratum IV (`core.sock`):** Use free `STEP OBSERVE` calls (`COST=0`) to recover $H_1$ and pre-reduce your weighted basis offline *before* starting billable `STEP HOP` calls — and always cancel **cumulative** phason drift ($P \delta^{(t)} \approx -P_{\text{acc}}$) so Hop 4 doesn't breach $r_{\text{inner}}$!
7. **Finale (`topdoor.sock`):** Remember each `STEP UNLOCK` consumes the pending `STEP BIND` (any retry needs a fresh free `BIND`), decode `K_door` into **32 raw bytes** for the `HMAC-SHA256` key, double-check `epoch` (from `topdoor` `OPEN`), `r4_receipt` (from `traversal.seal`), and `bind_reply_digest` (`DIGEST=` from the `BIND` reply header), then run a fresh `OPEN` for `STEP "HALL OPT-IN" <mac>`!
