---
title: "Chapter 05 — Rivest"
chapter: 5
door: "ssh -tt rivest@25519.ai"
acts: "Teaser QAM · Signed Board 00 · VT520 Scope · Stereo Tape · SB-12 WPM"
subtitle: "4×16-QAM teaser demodulation, Ed25519 trust triage on a shared dial-up BBS, kinetic VT520 random-dot motion steganography, stereo phase cancellation, RV64IM soft-float QMF reversal, and depth-6 wavelet packet tree pruning."
status: "solved"
math: true
weight: 5
---

![ZAILGO Chapter 05 — The Complete Roadmap](images/01_roadmap.jpg)

## Quick Overview: How Chapter 05 Works

Connect with the **same Ed25519 SSH key** that cleared Chapters 01–04, using a live interactive PTY (`-tt`):

```bash
ssh -tt -i ~/.ssh/id_ed25519 rivest@25519.ai
```

Unlike Chapters 02–04 (which split their stages across multiple HMAC-ratcheted Unix sockets), Chapter 05 puts **everything** behind a single simulated **14400 bps `8-N-1` Hayes AT serial modem relay** at `/run/edward/ch05/modem.sock` (launched interactively with `modem`, `nc -U /run/edward/ch05/modem.sock`, or `socat - UNIX-CONNECT:/run/edward/ch05/modem.sock`).

Inside `/srv/ch05/` and `/etc/edward/ch05/`, you'll find:
- `/srv/ch05/phonebook.txt` — Trustless Telco dial directory (`202-555-0195` switchboard + Boards `01`–`03` on `0101`–`0103`)
- `/opt/edward/docs/ch05/modem.1` — complete AT command, VT520 scope, SB-12 Line Card, and BBS manual
- `/etc/edward/ch05/root.pub`, `anchor.sig`, `bbs-board00.json`, `bbs-board00.sig` — Ed25519-signed host anchor and read-only HPI-1995 incident archive
- `/srv/ch05/tec-fmodem.rv64`, `sb12-cal.trace` (+ `.sig`), `http-418.trace` (+ `.sig`) — stripped RISC-V fractal modem binary and two calibration traces (one authentic, one forged!)

### The Big Story Arc of Chapter 05
1. **Teaser Extraction (`4×16-QAM`):** Demodulate the [Chapter 05 launch broadcast on X](https://x.com/wedtm/status/213226502073813076) to recover the SSH user (`rivest@25519.ai`), the 64-hex `knock` key, and three operational riddles.
2. **Ed25519 Signature Triage (`root.pub`):** Ignore unsigned player chatter on the live dial-up BBS (`https://25519.ai/bbs`, Boards `01`–`03`) and reject the rogue-signed `http-418.trace`. Verify `bbs-board00.json` and `sb12-cal.trace` under `root.pub` — Board 00 points you to the **SB-12 phosphor scope** on `202-555-0197` and tells you which milk Alice hates in the breakroom thread.
3. **Kinetic Snow Scope (`202-555-0197`):** Dial the VT520 scope and track inter-frame horizontal drift across random ASCII snow to expose the gateway audio path **`/bbs/tape-d5e4.wav`**.
4. **Stereo Phase Cancellation (`tape-d5e4.wav`):** Separate the stereo audio into `L + R` (loud Bell Atlantic intercept decoy: `0144` / `anchor`) and **`L - R`** (Bob's quiet voice underneath), revealing the real SB-12 Line Card number **`202-555-0199`** and desk word **`almond`**.
5. **RV64IM QMF + Wavelet Packet Modulation (`202-555-0199`):** Reverse and emulate `tec-fmodem.rv64` to decode live 4096-sample `rx` nonces and extract its exact 8-tap periodic QMF filter `(h, g)`. For each of 3 rounds, prune a depth-6 wavelet packet tree over a 64×64 jammer grid to isolate **32 wholly clear time-frequency tiles**, synthesize four orthonormal 64-sample WPM blocks, clear all 3 rounds (`CLEAR`), and opt into the public ledger with `HALL ON`!

---

## Before You Start: 5 Signal-Processing & Crypto Concepts in Plain English

| Term | Plain-English Analogy | Where Chapter 05 Uses It |
| --- | --- | --- |
| **4×16-QAM (5-Fold Constellation)** | The exact same 4-carrier, 30-baud modem protocol introduced in Chapter 04 (`1350, 2100, 2850, 3600 Hz` with `BARKER13 + SIGIL15` sync and nibble-XOR parity on carrier 3). | **Layer-0** ([launch broadcast](https://x.com/wedtm/status/213226502073813076) outro burst) |
| **Kinetic Random-Dot Display** | Each individual frame is pure uniform random ASCII noise, so a single screenshot shows nothing. When consecutive frames drift sideways at different speeds for foreground vs. background, your eyes (or a simple frame-shift correlation) instantly see crisp block letters pop out! | **Stage 1** (`ATDT 202-555-0197` VT520 phosphor scope) |
| **Stereo Phase Cancellation (`L - R`)** | Center-panned ("mono") audio is identical in the left and right channels ($L = M + S,\; R = M - S$). Taking `L - R` cancels the loud center-panned voice to zero while doubling any out-of-phase signal hidden underneath it! | **Stage 2** (`https://25519.ai/bbs/tape-d5e4.wav`) |
| **Periodic Orthogonal QMF (`h`, `g`)** | A Quadrature Mirror Filter splits a length-$N$ signal into a low-frequency half (`h`) and a high-frequency half (`g`, where $g_k = (-1)^k h_{7-k}$) using circular wraparound mod $N$. Because the matrix is strictly orthogonal, its transpose reconstructs the exact original signal with zero energy loss! | **Stage 3A** (`tec-fmodem.rv64` + `tx` synthesis) |
| **Wavelet Packet Tree Pruning (WPM)** | Instead of splitting *only* the low band like a standard DWT, a depth-6 wavelet packet tree lets you choose independently at each node whether to split in frequency (trading time resolution for frequency resolution) — shaping 64 rectangular tiles to dodge a 50%-jammed time-frequency grid with **0% leakage**! | **Stage 3B** (`202-555-0199` SB-12 Line Card `STEP`) |

---

## Layer-0 — Teaser Extraction & Ed25519 Trust Triage

![Ch05 Layer-0: 4x16-QAM Teaser and Signature Triage](images/02_teaser_board00.jpg)

### 1. Demodulating the Launch Broadcast (`4×16-QAM`)
The [Chapter 05 launch broadcast](https://x.com/wedtm/status/213226502073813076) (accompanied by the Zalgo text `4, 8, 15, 16, 23, 42` and intro DTMF tones `07211995` at `5.26s–5.93s`) ends with the **5-ring orbital sigil** (`1, 4, 8, 2, 6` dots) and a clean **4×16-QAM** burst from `69.75s` to `77.22s`.

It uses the exact same `CH-B` physical layer from Chapter 04:
- **Sample rate / baud:** `48000 Hz`, `30 baud` (`1,600` samples/symbol)
- **Carriers:** `1350, 2100, 2850, 3600 Hz` (`45, 70, 95, 120` cycles/symbol — mutually orthogonal)
- **Sync preamble (`32` symbols):** `BARKER13 * (2 + 2i)`, cardinal phase pilots `(2, 2i, -2, -2i)`, and `SIGIL15`
- **Constellation:** $z(n) = \sum_{k=0}^3 (2 \operatorname{bit}_k(n) - 1)\, e^{2\pi i k / 5}$ with carrier 3 carrying `n0 ^ n1 ^ n2` parity

Demodulating all **192 data frames** yields **192/192 parity passes (0 errors)**:

```text
rivest@25519.ai
knock=047127703205986e317cd308f194888b0da0010184be4a419f381d430bba2048
Borrowed names speak on the shared wire; trust only a proven hand.
Still snow hides a drifting path; listen beneath the louder voice.
Prune the echoed octaves, and answer only where the silence holds.
```

> **Note:** Unlike Chapter 04's per-player HMAC `knock_token`, `modem.1` confirms that `OPEN <knock> <desk_word>` takes the **exact 64-hex teaser `knock` string directly**.

### 2. Verifying Signatures Under `/etc/edward/ch05/root.pub`
The first riddle — *"Borrowed names speak on the shared wire; trust only a proven hand"* — warns you that Boards `01`–`03` on the dial-up BBS (mirrored at `https://25519.ai/bbs`) are player-writable and unsigned, and that not every file in `/srv/ch05/` is authentic. Verify all four signatures offline against `/etc/edward/ch05/root.pub` first:

```python
import hashlib
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PublicKey

root_pub = Ed25519PublicKey.from_public_bytes(
    bytes.fromhex(open("root.pub").read().strip())
)

# 1. anchor.sig: signs "endgame/ch05/host-anchor/v1\0" + first two lines (with LFs)
anc_lines = open("anchor.sig", "rb").read().splitlines(keepends=True)
sig_anc = bytes.fromhex(anc_lines[2].decode().split("=", 1)[1].strip())
root_pub.verify(sig_anc, b"endgame/ch05/host-anchor/v1\x00" + anc_lines[0] + anc_lines[1])

# 2. bbs-board00.sig: signs "endgame/ch05/bbs-board00/v1\0" + exact JSON bytes
b00 = open("bbs-board00.json", "rb").read()
b00_sig = open("bbs-board00.sig").read().splitlines()
assert hashlib.sha256(b00).hexdigest() == b00_sig[0].split("=", 1)[1].strip()
root_pub.verify(
    bytes.fromhex(b00_sig[1].split("=", 1)[1].strip()),
    b"endgame/ch05/bbs-board00/v1\x00" + b00,
)

# 3. Trace files: .sig is a raw 64-byte Ed25519 signature over the raw .trace bytes
for name in ("sb12-cal.trace", "http-418.trace"):
    try:
        root_pub.verify(open(f"{name}.sig", "rb").read(), open(name, "rb").read())
        print(f"[OK]   {name}")
    except Exception:
        print(f"[FAIL] {name}  <-- forged decoy!")
```

Results:
- **`[OK]`** `anchor.sig`, `bbs-board00.json`, and **`sb12-cal.trace`**
- **`[FAIL]`** `http-418.trace` — forged signature decoy!

Reading the verified **`bbs-board00.json`** archive hands you the next two breadcrumbs:
- **Thread #5 (Post #502, `sysop_w`):** Dial **`202-555-0197`** on a live `80×24` VT520 terminal and watch the drifting snow to get the night-desk tape path on `https://25519.ai`, then listen **under** the Bell Atlantic intercept loop and follow Bob — not the intercept lady.
- **Thread #2 (Post #202, `metamorph`):** *"Throwing the almond carton out right now and picking up sealed soy milk at lunch. **Alice hates almond milk too.**"*

---

## Stages 1 & 2 — Kinetic Snow Scope (`0197`) & Stereo Phase Cancellation

![Ch05 Stages 1-2: Kinetic Snow Scope and Stereo Phase Cancellation](images/03_scope_tape.jpg)

### Stage 1: Decoding the Drifting Snow on `202-555-0197`
Attach to `/run/edward/ch05/modem.sock` in an `80×24` PTY and dial `ATDT 202-555-0197` (`CONNECT 9600/SB12-SCOPE`). The server streams roughly **15 frames per second** of sparse cursor-positioned VT520 updates (`\x1b[<row>;<col>H<char>`) over a 9-character snow alphabet (`' ', '#', '$', '%', '&', '8', '@', 'M', 'W'`).

If you inspect any single frame statically, it looks like pure uniform noise. The secret is **motion contrast**:
- Between consecutive frames $F_{t-1}$ and $F_t$, the **background snow drifts left** by $d_t \in \{-1, -2\}$ columns (`np.roll(F[t-1], dx, axis=1)` matches ~825/1920 cells vs. ~550/1920 by chance).
- Inside the hidden letter silhouettes, the characters **do not follow the background's leftward drift**.
- To eliminate 1-column horizontal bleed at letter edges, test **both** backward ($F_t$ vs. $F_{t-1}$ shifted by $d_t$) and forward ($F_t$ vs. $F_{t+1}$ shifted by $-d_{t+1}$) agreement and take the maximum: only pixels strictly inside the letters fail both!

```python
import re, numpy as np

# Given timed chunks grouped by >20 ms inter-frame pauses into raw frame byte strings:
grid = np.full((24, 80), 32, dtype=np.uint8)
frames = []
for raw in frames_raw:
    for m in re.finditer(r"\x1b\[(\d+);(\d+)H(.)", raw.decode("latin1"), re.S):
        r, c, ch = int(m.group(1)) - 1, int(m.group(2)) - 1, ord(m.group(3))
        if 0 <= r < 24 and 0 <= c < 80:
            grid[r, c] = ch
    frames.append(grid.copy())

acc_bwd = np.zeros((24, 80))
acc_fwd = np.zeros((24, 80))
for t in range(1, len(frames) - 1):
    d1 = -1 if np.sum(frames[t] == np.roll(frames[t - 1], -1, axis=1)) >= np.sum(frames[t] == np.roll(frames[t - 1], -2, axis=1)) else -2
    d2 = -1 if np.sum(frames[t + 1] == np.roll(frames[t], -1, axis=1)) >= np.sum(frames[t + 1] == np.roll(frames[t], -2, axis=1)) else -2
    acc_bwd += (frames[t] == np.roll(frames[t - 1], d1, axis=1))
    acc_fwd += (frames[t] == np.roll(frames[t + 1], -d2, axis=1))

fg_score = np.maximum(acc_bwd, acc_fwd) / (len(frames) - 2)
for y in range(2, 20):
    print("".join("#" if fg_score[y, x] < 0.42 else " " for x in range(80)))
```

Averaging ~12 seconds (~180 frames) prints two crisp rows of block ASCII:

```text
/BBS/TAPE-
D5E4.WAV
```

*(Per `modem.1`, gateway paths may be entered uppercase or lowercase at `https://25519.ai` → **`https://25519.ai/bbs/tape-d5e4.wav`**.)*

### Stage 2: Isolating Bob's Voice Beneath the Intercept Loop
Download `tape-d5e4.wav` (`48 kHz`, 16-bit **stereo**, `16.40s`) and compute the mid (`L + R`) and side (`L - R`) channels:

```python
import wave, numpy as np

with wave.open("tape-d5e4.wav", "rb") as w:
    sr = w.getframerate()
    raw = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).reshape(-1, 2).astype(np.float64)

L, R = raw[:, 0], raw[:, 1]
for name, sig in (("mid_LpR", 0.5 * (L + R)), ("side_LmR", L - R)):
    s16 = np.clip(sig / (np.max(np.abs(sig)) + 1e-12) * 0.9 * 32767, -32767, 32767).astype(np.int16)
    with wave.open(f"tape_{name}.wav", "wb") as wo:
        wo.setnchannels(1); wo.setsampwidth(2); wo.setframerate(sr)
        wo.writeframes(s16.tobytes())
```

- **`L + R` (loud center-panned decoy):** A Bell Atlantic intercept recording telling you to dial `202-555-0144` and send desk code `anchor`. **Trap!** As `modem.1` warns, hitting the intercept decoy costs **2 credits** out of 6!
- **`L - R` (phase-cancelled side channel — crystal clear!):** Bob's voice underneath:
  > *"Ignore that intercept loop. Torres left it running to burn wardialers. Take the main BBS switchboard number, change the last two digits to 99, and when OPEN asks for the desk word, use the milk Alice hates in the breakroom thread."*

Putting those together:
- Switchboard `202-555-0195` → change last two digits to `99` → **`202-555-0199`**
- Milk Alice hates (Board 00 Thread #2) → **`almond`**

---

## Stage 3A — Reversing `tec-fmodem.rv64` & Extracting the Exact Periodic QMF

![Ch05 Stage 3A: Reversing tec-fmodem.rv64 and Periodic QMF](images/04_rv64_qmf.jpg)

Before dialing `202-555-0199`, `modem.1` tells you that each `FRAME` sends a `4096`-sample float32 `rx` signal to feed into `/srv/ch05/tec-fmodem.rv64` (producing a 16-byte nonce on stdout) and asks you to transmit back a `tx` waveform built with the **"same periodic QMF"**.

Inspecting `tec-fmodem.rv64` shows a tiny, statically linked, stripped **`RV64IM` soft-float** ELF (`1,661` instructions in `.text`, zero compressed instructions, zero FP ISA extensions — only Linux syscalls `read=63`, `write=64`, `exit=93`):
- **`.rodata` (`0x01000190`, 32 bytes):** Four double-precision Vaidyanathan lattice angles (`+0.04702262363396585`, `-0.105860120812431`, `+0.07441279800608754`, `+0.7698228625698259`).
- **Startup (`0x010011b0–0x01001414`):** Multiplies the 4 orthogonal $2\times 2$ lattice rotations to populate the **8-tap orthogonal lowpass QMF `h[0..7]`** at `0x01008628`, and immediately derives the **8-tap highpass mirror filter `g[0..7]`** at `0x01008668` via $g_k = (-1)^k h_{7-k}$ (`xori a4, a0, 7` + sign-bit XOR).
- **Exact QMF Analysis Loop (`0x010014c8–0x010015b8`):** Reads 16,384 bytes (`4,096` float32 LE samples), converts to float64, and performs a 3-level periodic Mallat DWT (`N = 4096 → 2048 → 1024`) using **positive circular shift `(2*i + k) mod N`**:
  $$\text{lo}[i] = \sum_{k=0}^{7} h_k\, x[(2i + k) \bmod N], \qquad \text{hi}[i] = \sum_{k=0}^{7} g_k\, x[(2i + k) \bmod N].$$

Running `tec-fmodem.rv64` inside `qemu-riscv64` (or a ~180-line native C `RV64IM` emulator, which executes all 11.7M instructions in **~50 ms** on a laptop!) on `sb12-cal.trace` (bytes `20..16404`) reproduces the trace's exact 16-byte nonce (`8618c8a3bff81b5fd5235a380d6e82bf`) bit-for-bit and dumps the exact 8-tap filter taps straight from `0x01008628`:

```python
import numpy as np

H = np.array([
     0.71125146008587858,  0.68943360454644365,
    -0.042206995823725495, 0.061932782854698602,
     0.07050520914355704, -0.077729188068627553,
    -0.032442892219162439, 0.033469581854032794,
], dtype=np.float64)
G = np.array([((-1) ** k) * H[7 - k] for k in range(8)], dtype=np.float64)

def qmf_ana(x: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    N = len(x); half = N // 2
    lo = np.zeros(half, dtype=np.float64)
    hi = np.zeros(half, dtype=np.float64)
    for i in range(half):
        idx = (2 * i + np.arange(8)) % N
        lo[i] = np.dot(H, x[idx])
        hi[i] = np.dot(G, x[idx])
    return lo, hi

def qmf_syn(lo: np.ndarray, hi: np.ndarray) -> np.ndarray:
    half = len(lo); N = 2 * half
    x = np.zeros(N, dtype=np.float64)
    for i in range(half):
        idx = (2 * i + np.arange(8)) % N
        # CRITICAL: Use np.add.at (NOT x[idx] += ...)!
        # For N = 2 or N = 4, idx contains duplicate indices modulo N;
        # NumPy fancy-index += silently drops duplicate accumulations!
        np.add.at(x, idx, H * lo[i] + G * hi[i])
    return x
```

> **Critical bug trap (`N < 8` wraparound):** A depth-6 wavelet packet tree on a 64-sample block descends all the way to **`N = 4` and `N = 2`**. Because the filter has 8 taps, `(2*i + np.arange(8)) % N` wraps around multiple times and repeats indices when $N < 8$. Writing `x[idx] += ...` in NumPy silently breaks orthogonality at $N \in \{2, 4\}$ (`err ≈ 1.7`!). Using **`np.add.at(x, idx, ...)`** (or an explicit `for k in range(8)` loop) restores exact machine-precision orthogonality (`~2.2e-16`) for **every** $N \in \{2, 4, 8, 16, 32, 64\}$!

---

## Stage 3B — Depth-6 Wavelet Packet Tree Pruning & Clearing All 3 Rounds (`202-555-0199`)

![Ch05 Stage 3B: Depth-6 WPM Tree Pruning and 3-Round Clear](images/05_wpm_pruning.jpg)

### Understanding the SB-12 Line Card Protocol (`modem.1`)
Dial `ATDT 202-555-0199` (`CONNECT 9600/TEC-FRACTAL`) and send:

```text
OPEN 047127703205986e317cd308f194888b0da0010184be4a419f381d430bba2048 almond
```

For each of **3 rounds**, the server emits one line:
```text
FRAME <round> <token_64hex> <slots_4digits> <grid_b64> <rx_b64>
```
and expects one line back:
```text
STEP <token_64hex> <nonce_32hex> <mask_16hex> <tx_b64>
```

Let's map every field cleanly:
1. **`nonce` (32 lowercase hex chars):** Base64-decode `rx_b64` (`16,384` bytes = `4,096` float32 LE), pipe it into `tec-fmodem.rv64`, and hex-encode the 16-byte stdout.
2. **`grid` (`512` bytes → `64 × 64` jammer bitmap):** 64 time rows (`r = 0..63`), 64 packet columns (`c = 0..63`), LSB-first within each byte (`grid[r, c] = (gbytes[r*8 + c//8] >> (c % 8)) & 1`). Exactly **50% (`2048/4096`)** of cells are jammed (`1`).
3. **Depth-6 WPM Tree & `mask` (16 lowercase hex chars = 64 bits):**
   - A node at depth $d \in \{0, \dots, 6\}$ starting at column $c_0$ has width $W = 2^{6-d}$ columns (`c0 .. c0+W-1`) and **$W$ coefficients**, each covering $T = 2^d$ consecutive time rows (`rows [t*T .. (t+1)*T - 1]`). Notice every tile has area $T \times W = 64$ cells!
   - Internal nodes at depths $0..5$ are numbered in BFS order (`idx = 0..62`, root=`0`, low child=`2*idx+1`, high child=`2*idx+2`). Setting bit `idx` of `mask` splits node `idx` into its low and high QMF children; leaving it `0` makes node `idx` a leaf (all descendants of a leaf, plus **bit 63**, must remain `0`).
   - Run a **10-line bottom-up dynamic program** on the tree to maximize the number of **wholly clear (`sum == 0`) tiles**: on `sb12-cal.trace` and every live frame, the optimal tree yields **exact `32 / 64` wholly clear tiles**!
4. **Modulating the 4 WPM Blocks (`tx_b64`):**
   - Split the 16-byte `nonce` into four 4-byte quarters (`0..3`), and order them according to `slots` (e.g., `2031` → bytes `8..11`, `0..3`, `12..15`, `4..7`).
   - For each block (`32` bits, MSB first), walk the leaves of your pruned tree in **low-to-high leaf order**, then **time order (`t = 0..W-1`)**.
   - Place **`+1 / sqrt(128) ≈ +0.088388`** for bit `1` and **`-1 / sqrt(128) ≈ -0.088388`** for bit `0` on the 32 wholly clear tiles, and **`0.0`** on all 32 jammed tiles!
   - Synthesize each 64-sample block bottom-up through `qmf_syn` and concatenate all 4 blocks as `256` little-endian `float64` values (`2,048` bytes → `2,732`-char padded base64).
   - **Check all three server invariants automatically via Parseval's theorem:**
     - Clear coefficient magnitudes: $1 / \sqrt{128} \approx 0.08839 > 0.08$ ✓
     - Total TX energy: $4 \times 32 \times (1/128) = 1.000000000$ (within $10^{-6}$) ✓
     - Weighted jammed energy: $\approx 10^{-32} \ll 1\%$ ✓

### Complete Offline-Verified Solver Core
```python
import base64, subprocess, numpy as np
from functools import lru_cache

def wpm_analyze(block: np.ndarray, mask: int):
    leaves = []
    def rec(vec, idx, d, c0):
        W = len(vec)
        if d < 6 and ((mask >> idx) & 1):
            lo, hi = qmf_ana(vec)
            rec(lo, 2 * idx + 1, d + 1, c0)
            rec(hi, 2 * idx + 2, d + 1, c0 + W // 2)
        else:
            leaves.append((d, c0, W, vec))
    rec(block, 0, 0, 0)
    return leaves

def wpm_synthesize(leaf_iter, mask: int) -> np.ndarray:
    def rec(idx, d):
        if d < 6 and ((mask >> idx) & 1):
            return qmf_syn(rec(2 * idx + 1, d + 1), rec(2 * idx + 2, d + 1))
        return next(leaf_iter)
    return rec(0, 0)

def solve_frame(slots: str, grid_b64: str, rx_b64: str, emu_cmd: list[str]) -> tuple[str, str, str]:
    gbytes = base64.b64decode(grid_b64)
    rxbytes = base64.b64decode(rx_b64)

    # 1. Decode 16-byte nonce via tec-fmodem.rv64
    nonce = subprocess.check_output(emu_cmd, input=rxbytes)
    assert len(nonce) == 16

    # 2. Unpack 64x64 jammer grid (LSB-first per byte)
    grid = np.zeros((64, 64), dtype=np.uint8)
    for r in range(64):
        for c in range(64):
            grid[r, c] = (gbytes[r * 8 + (c // 8)] >> (c % 8)) & 1

    # 3. Bottom-up DP to prune depth-6 tree for exact 32 wholly clear tiles
    @lru_cache(None)
    def dp(d: int, c0: int) -> tuple[int, bool]:
        W = 64 >> d; T = 1 << d
        clear_here = sum(1 for t in range(W) if grid[t * T:(t + 1) * T, c0:c0 + W].sum() == 0)
        if d == 6:
            return clear_here, False
        l, _ = dp(d + 1, c0)
        r, _ = dp(d + 1, c0 + W // 2)
        return (l + r, True) if (l + r > clear_here) else (clear_here, False)

    tot, _ = dp(0, 0)
    assert tot == 32, f"Expected 32 clear tiles, got {tot}"

    mask = [0]
    def build_mask(idx: int, d: int, c0: int):
        W = 64 >> d
        if dp(d, c0)[1]:
            mask[0] |= 1 << idx
            build_mask(2 * idx + 1, d + 1, c0)
            build_mask(2 * idx + 2, d + 1, c0 + W // 2)
    build_mask(0, 0, 0)
    m = mask[0]
    assert (m >> 63) == 0

    # 4. Synthesize 4 orthonormal 64-sample WPM blocks in `slots` quarter order
    amp = 1.0 / np.sqrt(128.0)
    blocks = []
    for s_ch in slots:
        q = int(s_ch)
        qbytes = nonce[4 * q : 4 * q + 4]
        bits = [(qbytes[i // 8] >> (7 - (i % 8))) & 1 for i in range(32)]
        leaf_vecs, bit_pos = [], [0]

        def fill(idx: int, d: int, c0: int):
            W = 64 >> d; T = 1 << d
            if d < 6 and ((m >> idx) & 1):
                fill(2 * idx + 1, d + 1, c0)
                fill(2 * idx + 2, d + 1, c0 + W // 2)
            else:
                v = np.zeros(W, dtype=np.float64)
                for t in range(W):
                    if grid[t * T:(t + 1) * T, c0:c0 + W].sum() == 0:
                        v[t] = amp if bits[bit_pos[0]] else -amp
                        bit_pos[0] += 1
                leaf_vecs.append(v)

        fill(0, 0, 0)
        assert bit_pos[0] == 32
        blocks.append(wpm_synthesize(iter(leaf_vecs), m))

    tx = np.concatenate(blocks).astype("<f8")

    # 5. Offline roundtrip self-verification (zero-credit safety check!)
    assert abs(float(np.sum(tx ** 2)) - 1.0) < 1e-10
    rec = bytearray(16); jam_e = 0.0
    for b_idx, s_ch in enumerate(slots):
        q = int(s_ch); rec_bits = []
        for d, c0, W, vec in wpm_analyze(tx[64 * b_idx : 64 * (b_idx + 1)], m):
            T = 1 << d
            for t in range(W):
                occ = grid[t * T:(t + 1) * T, c0:c0 + W].mean()
                jam_e += occ * (vec[t] ** 2)
                if occ == 0.0:
                    assert abs(vec[t]) > 0.088
                    rec_bits.append(1 if vec[t] > 0 else 0)
        for i, b in enumerate(rec_bits):
            if b:
                rec[4 * q + (i // 8)] |= 1 << (7 - (i % 8))
    assert bytes(rec) == nonce and jam_e < 1e-12

    return nonce.hex(), f"{m:016x}", base64.b64encode(tx.tobytes()).decode("ascii")
```

### Clearing & Opting Into the Hall (`HALL ON`)
- **PTY line-length gotcha:** Each `STEP <token> <nonce> <mask> <tx>` line is **`~2,854` bytes** long — larger than macOS/Linux's default `1,024`-byte canonical PTY input buffer (`MAX_CANON`). Always put your local automation PTY into **raw mode (`tty.setraw(slave)`)**, send `ATE0` to disable command echo, and write `STEP ...\r\n` in small chunks (`128` bytes with `5 ms` pacing) so the kernel never silently truncates `tx_b64`!
- After three consecutive `OK <receipt>` replies, the line card emits:
  ```text
  CLEAR <final_receipt_64hex>
  ```
- Send **`HALL ON`** (either immediately after `CLEAR`, or on a fresh redial + `OPEN <knock> almond`) → **`OK HALL ON`** to display your Chapter 05 **`V`** badge on `https://25519.ai/`!
- **Bonus — The Trustless Telco BBS (`202-555-0195`):** You also get **1 free daily post** (resets at `00:00 UTC`) on Boards `01`–`03` (mirrored live at `https://25519.ai/bbs`), plus optional 10-post `PACK` burns (`100,000 $UNKN`).

---

## "Don't Get Locked Out" — Chapter 5 Safety Checklist

1. **You have 6 credits per key on `202-555-0199`:** Wrong desk word or invalid signal costs **1 credit**; calling the **intercept decoy (`202-555-0144` / `anchor`)** or triggering an **ISI decoy** costs **2 credits**.
2. **Verify every server file against `/etc/edward/ch05/root.pub` first:** Ignore `http-418.trace` (forged signature!) and treat unsigned posts on live BBS Boards `01`–`03` as untrusted player chatter.
3. **Never confuse `L + R` with `L - R` on `tape-d5e4.wav`:** Always dial **`202-555-0199`** (switchboard `0195` → `99`) with desk word **`almond`** — never `0144` / `anchor`.
4. **Fix NumPy `N < 8` wraparound in `qmf_syn`:** Always use **`np.add.at(x, idx, ...)`** (or an explicit loop over `k = 0..7`) so `N = 2` and `N = 4` synthesis levels stay strictly orthogonal (`err ≈ 2e-16`), and test the full 4-block roundtrip offline on `sb12-cal.trace` before touching `202-555-0199`.
5. **Check `mask` bit hygiene:** BFS bits `0..62` only, low child before high child, every descendant of an unsplit leaf set to `0`, and **bit 63 strictly `0`**.
6. **Use raw PTY mode (`tty.setraw`) + chunked writes for `STEP`:** A `STEP` line is `~2,854` bytes — canonical-mode PTYs truncate at 1,024 bytes unless switched to raw mode!
7. **Always verify every `STEP` 100% offline before transmitting** (`energy == 1.0`, `min_mag > 0.088`, `jammed_energy < 1e-12`, and `wpm_analyze` recovers the exact 16-byte `nonce`), then send **`HALL ON`** after `CLEAR`!
