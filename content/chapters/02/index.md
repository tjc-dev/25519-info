---
title: "Chapter 02 — Shamir"
chapter: 2
door: "ssh -tt shamir@25519.ai"
acts: "STEP Ratchet · Ledger · Oracle · Custodians · Envelope · Finale"
subtitle: "Chained HMAC sessions, a tampered ledger, a ±16 Hadamard oracle, HKDF + AES-256-GCM, a lying custodian, and three canonicalization engines."
status: "solved"
math: true
weight: 2
---

![ZAILGO Chapter 02 — The Complete Roadmap](images/01_roadmap.jpg)

## Quick Overview: How Chapter 02 Works

Chapter 02 lives behind an SSH server at **`shamir@25519.ai`**. Inside the server, you'll find:

- **Manual pages** in `/opt/edward/docs/ch02/` (`ledger.1`, `oracle.1`, `custodian.1`, `envelope.1`, `finale.1`) — always read these first!
- **Stage folders** in `/srv/ch02/` (`act1`, `act2`, `act3`, `act4`, `finale`) — each unlocks as you clear the previous act.
- **Root trust key** at `/etc/edward/ch02/root.pub` — the single public key you can unconditionally trust.
- **Live Unix sockets** in `/run/edward/ch02/*.sock` — this is how you "talk" to each stage's judge/verifier.

Every stage works like a relay race: clearing Act 1 gives you a receipt and unlocks Act 2; Act 2's secret and receipt unlock Act 3's encrypted vault; Act 3's receipt starts Act 4's chain; and the Finale bundles every piece together into one final proof.

---

## Before You Start: 6 Crypto Concepts in Plain English

If terms like *HMAC*, *Ed25519*, or *HKDF* sound intimidating, don't worry — you only need six simple mental models for the entire chapter:

| Term | Plain-English Analogy | How Chapter 02 Uses It |
| --- | --- | --- |
| **Hash (`SHA-256`)** | A **digital fingerprint** of any text or file. Change even one letter or byte, and the 64-character hex fingerprint changes completely. It's one-way — you can check a fingerprint, not reverse it. | Linking ledger records, summarizing transcripts, and building the Finale `SEAL` proof. |
| **MAC (`HMAC-SHA256`)** | A **fingerprint locked with a shared secret key** — like a tamper-proof wax seal that only someone holding the secret key can stamp or verify. | Signing every `STEP` command you send, signing Act 4 envelopes, and checking `vault_tag` in the Finale. |
| **Digital Signature (`Ed25519`)** | A **tamper-proof autograph**. The server signs data with a private key nobody sees; you verify it with a public key (`root.pub` or `signer-b.pub`) to prove it wasn't forged. | Spotting real files vs. planted decoys in Act 1, Act 2, Act 3, and the Finale. |
| **Hex vs. Raw Bytes & `\0`** | **Hex** (`"71c2..."`) is just a human-readable way of printing raw computer bytes (`b"\x71\xc2..."`). **`\0` (NUL byte)** is an invisible zero byte (`0x00`) used like a comma so two fields can't blur together. | Whenever a spec says `bytes(key)`, convert hex to raw bytes (`bytes.fromhex(...)`). Whenever it says "NUL-separated", join strings with `"\x00"`. |
| **Big-Endian (`u16be`, `u32be`)** | Writing a number's bytes **most-significant byte first** (the same left-to-right order humans write numbers like `1,234`). | Packing record numbers (`u32be`), lengths (`u16be`), and Act 2's four 16-bit secret numbers (`>HHHH`). |
| **HKDF + AES-256-GCM** | **HKDF** is a "key blender" that turns existing secrets into a fresh 32-byte encryption key. **AES-256-GCM** is a locked safe that both encrypts data and refuses to open if a single bit (or extra label called `AAD`) is wrong. | Decrypting `/srv/ch02/act3/vault.enc` using your Act 2 outputs. |

### Your SSH Key & Player ID

1. **Keep your key safe:** Connect with a plain Ed25519 key:
   ```bash
   ssh -tt -i ~/.ssh/id_ed25519 shamir@25519.ai
   ```
   The server binds all your progress to this key — if you lose it, you cannot recover your progress.
2. **Compute your `player_id` once and save it:** Several stages ask for your **SSH Player ID**, defined as `SHA-256(wire_pubkey)`. That's simply the SHA-256 hash of the middle (base64-decoded) part of your `~/.ssh/id_ed25519.pub` file:
   ```python
   import base64, hashlib, pathlib

   pub_line = pathlib.Path("~/.ssh/id_ed25519.pub").expanduser().read_text().strip()
   wire_pubkey = base64.b64decode(pub_line.split()[1])
   player_id = hashlib.sha256(wire_pubkey).hexdigest()
   print("player_id =", player_id)
   ```
3. **Python setup:** Make sure you have Python 3 and the `cryptography` library installed locally (`pip install cryptography`) — it handles Ed25519, HKDF, and AES-GCM in just a few lines.

---

## Step 0: The Live Terminal & `STEP <payload> <mac>` Handshake

Before touching any puzzle, Chapter 02 tests whether you can speak its custom session protocol. Two teaser clues explain the rules:

- **Teaser 04 ("The Sponsor Fine Print", around `1:42`):** Stepping frame-by-frame through the racing fine print reveals:
  > *"Void outside a live terminal. Chain every turn in order."*
  - **"Void outside a live terminal"** → You must connect with a live interactive terminal (PTY), i.e., `ssh -tt -i ~/.ssh/id_ed25519 shamir@25519.ai`, and talk to sockets via `nc -U /run/edward/ch02/<name>.sock`.
  - **"Chain every turn in order"** → Every command you send depends on the server's reply to the *previous* command.
- **Field Note (`ch02-payload.jpeg`):** Gives the five hints that nail down the exact `STEP` formula:
  1. `cap` is a hex key → convert it to raw bytes (`bytes.fromhex(cap)`).
  2. Every field is separated by `\0` (NUL byte) and starts with a domain tag ("name tag") like `endgame/ch02/...`.
  3. Each `OPEN` gives you `session`, `nonce`, `cap`, `round=0`, and `digest` (which equals `SHA-256("endgame/ch02/init/v1\0" || session || "\0" || nonce || "\0" || cap)`).
  4. Each `STEP` signs `(domain_tag, nonce, round, digest, payload)`.
  5. Every accepted `STEP` hands back a **new `ROUND` and `DIGEST`** to use on your next turn.

![How the STEP payload mac Ratchet Works](images/02_step_ratchet.jpg)

### Exact `STEP` Signing Formula (Reusable Helper)

```python
import hashlib, hmac

def sign_step(cap_hex: str, nonce: str, round_num: int, digest: str, payload: str) -> str:
    key = bytes.fromhex(cap_hex)
    msg = "\x00".join([
        "endgame/ch02/step/v1",
        nonce,
        str(round_num),
        digest,
        payload,
    ]).encode("utf-8")
    return hmac.new(key, msg, hashlib.sha256).hexdigest()

# Usage:
# 1. Send: OPEN
# 2. Parse session, nonce, cap, round=0, digest from the OK line
# 3. Compute mac = sign_step(cap, nonce, round_num, digest, payload)
# 4. Send: STEP <payload> <mac>
# 5. Update round_num and digest from the server's "ROUND=... DIGEST=..." reply!
```

> **Safety Rule #1 (Budget & Hard-Locks):**
> - Getting `ERR bad-mac` costs **0 budget** — you can safely debug your MAC code until the server accepts it.
> - **However**, sending a **valid MAC** with a **wrong final answer** (`SUBMIT`, `COMMIT`, or `SEAL`) can **hard-lock the act** immediately, even if you still have budget left! Always verify your math 100% offline before sending a submission.
> - Reaching `BUDGET=0/N` does *not* lock you out — free submissions (like `COMMIT` in Act 2) are still allowed at `0/N`. Only sending *another* paid query at `0/N` locks the act.

---

## Act 1 — The Ledger (`/srv/ch02/act1`, `ledger.sock`)

### The Goal in Plain English
You're given a 12-entry history log (`seq = 0` through `11`) where each record is cryptographically linked to the previous one like a mini blockchain. Someone sabotaged the files: they planted a fake fork signed by an untrusted key, removed three real entries from the main log, left incomplete mirror files lying around, and changed the byte layout halfway through at `seq = 6`. Your job is to reconstruct the **one true 12-record chain** and submit its combined fingerprint (`act1_tip`).

![Act 1: Untangling the Tampered Ledger](images/03_act1_ledger.jpg)

### The Three Traps to Watch Out For
1. **The Decoy Signer (`signer-a.pub` vs. `signer-b.pub`):**
   There are two signer keys in `/srv/ch02/act1/`, and *both* have signed entries in `appends.log`! Don't guess — verify `anchor.sig` using `/etc/edward/ch02/root.pub`. The verified anchor tells you the **only legitimate `ledger_pub`** (and the true `genesis` hash for `seq = 0`). Everything signed by the other key is a decoy fork starting at `seq = 2`.
2. **The Missing Middle (`rotated.seg.gz` + `mirror/` trap):**
   - In `appends.log`, the authentic records for `seq = 6, 7, 8` are missing (only the fake fork is there!).
   - Do **not** use `mirror/006.json`..`011.json` — they omit signatures and drop `pad=...` fields so they hash to the wrong values.
   - Instead, decompress `rotated.seg.gz`! Its binary format starts with the 4-byte magic `LG02`, followed by repeated entries:
     `u32be(seq) || u16be(body_len) || body || sig(64 bytes)`.
     Inside it, you'll find the authentic, signed records for `seq = 6..8`.
3. **The `seq = 6` Framing Cutover (`cutover.note`):**
   `/srv/ch02/act1/cutover.note` says:
   `cutover seq=6: pre=u16be(len)||body post=body||0x0a`
   - For **`seq < 6`** (`0..5`): `frame = struct.pack(">H", len(body)) + body`
   - For **`seq >= 6`** (`6..11`): `frame = body + b"\n"` (append a single newline byte `0x0a`, *no* length prefix!)

### Step-by-Step Recipe
1. **Verify `anchor.sig`** under `/etc/edward/ch02/root.pub` on the NUL-separated UTF-8 string:
   `endgame/ch02/act1/anchor/v1\0<epoch>\0<count>\0<genesis>\0<ledger_pub>`
2. **Collect candidate records** from both `appends.log` (lines of `seq<TAB>body<TAB>sig_hex`) and `rotated.seg.gz` (`LG02` binary format).
3. **Walk `seq = 0` to `11`**, starting with `prev = b"\x00" * 32`:
   - Build `frame` using the `seq < 6` vs. `seq >= 6` cutover rule.
   - Compute `rec = SHA-256(b"endgame/ch02/act1/rec/v1\x00" + struct.pack(">I", seq) + prev + frame)` (32 raw bytes).
   - Verify the record's Ed25519 signature under `ledger_pub` on:
     `b"endgame/ch02/act1/sig/v1\x00" + struct.pack(">I", epoch) + rec`
   - Sanity checks: `rec_0.hex()` **must** equal `genesis` from `anchor.sig`, and each `seq` (`0..5`, `6..8` from `rotated.seg.gz`, `9..11` from `appends.log`) should have a unique valid record whose signature passes.
   - Set `prev = rec` and move to the next `seq`.
4. **Compute the final chain digest:**
   ```python
   act1_tip = hashlib.sha256(
       b"endgame/ch02/act1/chain/v1\x00" + b"".join(recs)  # recs[0]..recs[11], 32 raw bytes each
   ).hexdigest()
   ```
5. **Submit:** Open `/run/edward/ch02/ledger.sock` and send `STEP "SUBMIT <act1_tip>" <mac>`.
   - **Budget used:** `0` (`6/6` remaining!).
   - **Save for later:** `act1_tip` and `receipt_1`.

---

## Act 2 — The Oracle (`/srv/ch02/act2`, `oracle.sock`)

### The Goal in Plain English
The server is hiding four secret whole numbers `s = (s0, s1, s2, s3)`, each between `0` and `65,535` (16-bit unsigned integers). You are allowed up to **8 queries** (`budget = 8/8`). Each query lets you pick four weights `(a0, a1, a2, a3)` between `-16` and `+16`, and the server returns:

$$\text{y} = (a_0 s_0 + a_1 s_1 + a_2 s_2 + a_3 s_3) + \text{Giant Offset} + \text{Tiny Drift/Noise}$$

Imagine trying to weigh four pebbles (`s0, s1, s2, s3`) on a digital scale that has a **240-million-pound anvil** bolted onto it, *and* the scale drifts slightly every time you step on it!

![Act 2: Canceling a Giant Drifting Offset](images/04_act2_oracle.jpg)

### The Traps to Ignore
- **`/srv/ch02/act2/README` is a deliberate trap!** It tells you to *"Repeat `QUERY 1,0,0,0` eight times and average y."* If you do that, you burn all 8 queries and still have no idea what the ~240,000,000 offset is!
- **`cache.state` and `fallback.state` are decoys.** Ignore them.
- **What you SHOULD trust:** Verify `calibration.sig` under `/etc/edward/ch02/root.pub` over the exact bytes of `calibration.trace`. Looking at `calibration.trace` proves how the oracle actually works: a massive baseline offset (~250 million) plus tiny per-query drift/noise (~a few units).

### Why the `±16` Hadamard Trick Solves It Perfectly
You don't need advanced math to see why this works — it's just high-school algebra!

1. **Maximize your signal:** Use the largest allowed weights (`+16` and `-16`) instead of `1`s. That makes the pebbles 16× louder compared to the tiny noise.
2. **Query in opposite pairs (`+h` and `-h`):** If you query `(+16, +16, +16, +16)` and immediately query `(-16, -16, -16, -16)`, then **subtract the two replies**:
   - The giant ~240,000,000 offset **cancels out completely** (`Offset - Offset = 0`)!
   - The pebbles **double up** (`+16 - (-16) = +32`)!
3. **Use 4 balanced sign patterns (the `4×4` Hadamard matrix):** Send these exact **8 queries** (costs all `8/8` budget — remember `COMMIT` is free at `0/8`!):

| Query # | Send `QUERY ...` | What subtracting each pair isolates |
| :---: | --- | --- |
| 1 & 2 | `16,16,16,16` and `-16,-16,-16,-16` | $32(s_0 + s_1 + s_2 + s_3)$ |
| 3 & 4 | `16,-16,16,-16` and `-16,16,-16,16` | $32(s_0 - s_1 + s_2 - s_3)$ |
| 5 & 6 | `16,16,-16,-16` and `-16,-16,16,16` | $32(s_0 + s_1 - s_2 - s_3)$ |
| 7 & 8 | `16,-16,-16,16` and `-16,16,16,-16` | $32(s_0 - s_1 - s_2 + s_3)$ |

> **Tip:** Send each `+` and `-` pair right next to each other (so their timestamps `t` are only 1 step apart). Even better, instead of relying only on raw subtraction, fit a simple 6-variable linear least-squares model $y \approx a_0 s_0 + a_1 s_1 + a_2 s_2 + a_3 s_3 + c_0 + c_1 t$ to all 8 replies! That estimates both the giant offset $c_0$ **and** any linear drift $c_1 t$ at the same time.

### Solving, Double-Checking, and Submitting
```python
import hashlib, struct
import numpy as np

# Fill in your 8 replies as (t, [a0, a1, a2, a3], y):
rows = [
    # (1, [16, 16, 16, 16], 240222396), ...
]

# Fit y = a0*s0 + a1*s1 + a2*s2 + a3*s3 + c0 + c1*t
X = np.array([a + [1, t] for t, a, y in rows], dtype=float)
Y = np.array([y for _, _, y in rows], dtype=float)
params, *_ = np.linalg.lstsq(X, Y, rcond=None)
s = [int(round(v)) for v in params[:4]]

# Sanity check: residuals should be tiny (single digits), while shifting any s_i by ±1 jumps error by ~16!
residuals = [abs(y - (sum(ai * si for ai, si in zip(a, s)) + params[4] + params[5] * t)) for t, a, y in rows]
print("Recovered s =", s, "max residual =", max(residuals))

# Pack s0..s3 as 4 big-endian unsigned 16-bit integers (16 lowercase hex chars)
S_act2 = struct.pack(">HHHH", *s).hex()
print("S_act2 =", S_act2)

# Build transcriptDigest (ordered distinct t:a:y lines, LF-separated, NO trailing newline!)
lines = [f"{t}:{','.join(map(str, a))}:{y}" for t, a, y in sorted(rows)]
transcript_preimage = "\x00".join([
    "endgame/ch02/act2/transcript/v1",
    str(epoch),
    "\n".join(lines),
]).encode("utf-8")
transcript_digest = hashlib.sha256(transcript_preimage).hexdigest()
print("transcriptDigest =", transcript_digest)
```

Send `STEP "COMMIT <S_act2>" <mac>` on `oracle.sock`.
- **Save for later:** `S_act2`, `transcriptDigest` (the server also confirms it in the reply!), and `receipt_2`.

---

## Act 3 — The Custodians (`/srv/ch02/act3`, `custodian-{a,b,legacy}.sock`)

### The Goal in Plain English
This act is named after **Adi Shamir** (the `shamir@` in `shamir@25519.ai`!), inventor of **Shamir Secret Sharing**.

Here is the whole trick in one picture:
- Imagine a straight line drawn on a graph: $y(x) = a_0 + a_1 x$.
- The **secret** (`a0`) is where the line crosses the vertical axis at $x = 0$.
- Three "custodians" — **A** ($x = 1$), **B** ($x = 2$), and **L / legacy** ($x = 3$) — each hold one point $(x, y)$ on the line. Any **two** honest points are enough to draw the straight line and find $a_0$.
- **The twist:** One of the three custodians is a **clever liar**! Each custodian passes *individual* checks (valid Ed25519 signature and valid commitment $V = g^y \bmod P$). You can only catch the liar by testing all three pairs — `(A, B)`, `(A, L)`, and `(B, L)` — against a hidden **cross-term lock** $T = h^{(a_0 \cdot a_1) \bmod q} \bmod P$.

![Act 3: Catching the Lying Custodian](images/05_act3_custodians.jpg)

### Step A: Decrypt `/srv/ch02/act3/vault.enc`
First, read `/srv/ch02/act3/vault.format` and unlock `vault.enc` using your Act 2 outputs:

```python
import json
from cryptography.hazmat.primitives.kdf.hkdf import HKDF
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

raw = open("vault.enc", "rb").read()
iv, tag, ct = raw[:12], raw[12:28], raw[28:]  # Note: file puts tag BEFORE ciphertext!

key = HKDF(
    algorithm=hashes.SHA256(),
    length=32,
    salt=bytes.fromhex(receipt_2),
    info=b"endgame/ch02/act3-vault/v1",
).derive(bytes.fromhex(S_act2) + bytes.fromhex(transcript_digest))

aad = f"endgame/ch02/act3-vault/v1\x00{player_id}\x00{epoch}".encode("utf-8")
vault = json.loads(AESGCM(key).decrypt(iv, ct + tag, aad))
```

> **Watch out for the byte order!** `vault.enc` stores `iv(12) || tag(16) || ciphertext`, whereas Python's `AESGCM.decrypt()` expects `ciphertext + tag` at the end. Swapping `ct + tag` is the #1 bug beginners hit here!

Inside `vault`, you'll get:
- `vault_ticket` (64 lowercase hex characters)
- Group math parameters: prime `P`, subgroup order `q`, and generators `g` and `h`
- Each custodian's coordinate `x` (`A: 1`, `B: 2`, `L: 3`), public key, and expected commitments `V` and `T`.

### Step B: `BIND` and `REVEAL` All Three Custodians
Your budget is `8/8` shared across all three custodian sockets (`custodian-a.sock`, `custodian-b.sock`, `custodian-legacy.sock`). For each custodian:
1. Send `BIND <vault_ticket>` (cost 1) → returns `bind_token` (32 hex) plus `V` and `T`. Confirm `V` and `T` match `vault.enc`.
2. Send `REVEAL <bind_token>` (cost 1) → returns share `y` (32 hex) and an Ed25519 signature.
3. Verify the signature under that custodian's public key on `endgame/ch02/act3/reveal/v1\0<epoch>\0<custodian>\0<y>`, and verify `pow(g, int(y, 16), P) == V`.

Doing all three custodians costs `6/8` budget (leaving `2/8` spare). All three will pass their individual checks — that's expected!

### Step C: Test All Three Pairs to Catch the Liar
Now loop over all three pairs — `(A, B)`, `(A, L)`, and `(B, L)` — and draw the straight line through each pair:

```python
# shares = {"A": (1, yA_int, TA_int), "B": (2, yB_int, TB_int), "L": (3, yL_int, TL_int)}
for id1, id2 in [("A", "B"), ("A", "L"), ("B", "L")]:
    x1, y1, T1 = shares[id1]
    x2, y2, T2 = shares[id2]
    dx = x2 - x1
    dy = y2 - y1
    if dy % dx != 0:
        print(id1, id2, "-> slope not an integer (FAIL)")
        continue
    a1 = dy // dx          # Slope of the line
    a0 = y1 - a1 * x1      # Intercept at x = 0 (the candidate secret!)
    check = pow(h, (a0 * a1) % q, P)
    ok = (check == T1) and (check == T2)
    print(f"Pair ({id1},{id2}): ok={ok}  a0={a0:064x}")
```

Exactly **one** pair will print `ok=True` (in our run it was `B,L`, though always verify for your own account!).

### Step D: Submit
> **Formatting gotcha:** `COMMIT` requires `a0` to be **64 lowercase hex characters** (zero-padded on the left with `f"{a0:064x}"`!), even though `y` was only 32 hex chars!

Send `STEP "COMMIT <a0_64hex> <id1>,<id2>" <mac>` on any custodian socket (e.g., `COMMIT 000000... B,L`).
- **Save for later:** `S_act3` (the 64-hex `a0` value) and `receipt_3`.

---

## Act 4 — The Envelope (`/srv/ch02/act4`, `envelope.sock`)

### The Goal in Plain English
In cryptography, **canonicalization** means agreeing on *one exact byte-for-byte way* to pack a message before signing it. Why? Because `{"a":1,"b":2}` and `{"b": 2, "a": 1}` mean the same thing to a human, yet produce completely different HMAC tags!

Act 4 gives you **three different packing machines** (`E_JSON`, `E_KV`, and `E_TLV`) and three counters (`ctr = 1`, `2`, `3`). For each counter, the server uses a secret mapping from a `mode` (`M0`, `M1`, or `M2`) to one of those three packing machines — and **you don't have to guess which one**!

![Act 4 & Finale: Envelope Formats and the Final Seal](images/06_act4_finale.jpg)

### The Golden Trick: Always Call `SAMPLE` Before Each Counter!
Before submitting `ctr = 1`, `2`, or `3`:
1. Send `STATUS` → shows the current counter and the `next_nonce` you must put in your commit body.
2. Send `SAMPLE` → the server hands you a real, signed example (`HDR`, `BODY`, `SIG`) for the **current counter's active mode**!
3. Decode the `SAMPLE`'s `HDR` and `BODY` (from base64url), run all 3 of your local engines (`E_JSON`, `E_KV`, `E_TLV`) on it, and see which one reproduces the server's exact `SIG`.
   - This proves two things at once: (a) **which engine** matches that counter's mode, and (b) that your engine implementation has **zero byte bugs**!

### Exact Byte Rules for All Three Packing Machines

First, read `/srv/ch02/act4/envelope.key` (64 hex → 32 raw key bytes). Every `SUBMIT` looks like:
```text
SUBMIT HDR=<base64url(header_json)> BODY=<base64url(body_json)> SIG=<64_lower_hex>
```
*(Use URL-safe base64 without `=` padding: `base64.urlsafe_b64encode(...).rstrip(b"=").decode()`.)*

- **Header JSON:** `{"mode": "<mode from SAMPLE>", "ctr": <1|2|3>}`
- **Body JSON:**
  ```json
  {
    "act": "act4",
    "ctr": 1,
    "kind": "commit",
    "nonce": "<next_nonce from STATUS>",
    "receipt": "<receipt_3>",
    "tags": ["alpha", "beta"]
  }
  ```
  *(Commit `tags` must contain 2–8 ASCII strings matching `[A-Za-z0-9_-]{1,32}` with **at least two distinct strings**.)*

Now check the tiny differences between the three engines — **every detail below matters**:

| Rule | `E_JSON` (`J1`) | `E_KV` (`K2`) | `E_TLV` (`T3`) |
| --- | --- | --- | --- |
| **Prefix** | `b"J1\x00"` + `lower(receipt_3)` + `b"\x00"` + `ascii(ctr)` + `b"\x00"` | `b"K2\x00"` + `lower(receipt_3)` + `b"\x00"` + `ascii(ctr)` + `b"\x00"` | `b"T3\x00"` + `bytes(receipt_3)` + `u32be(ctr)` |
| **Body packing** | Compact JSON (`separators=(",",":")`), keys sorted, ending with `\n` (`LF`) | Sorted `key=value\r\n` lines (`CRLF` on every line!) | Sorted keys, each encoded as `u16be(len(k)) \|\| k \|\| u16be(len(v)) \|\| v` |
| **Hex case (`nonce` & `receipt` in body)** | **lowercase** | **UPPERCASE** *(header prefix `receipt_3` stays lowercase!)* | **lowercase** |
| **How `tags` are formatted** | Keep original order & duplicates (JSON array) | Sort alphabetically, join with `,`, **keep** duplicates | Sort alphabetically, **deduplicate**, join with byte `0x1f` |
| **Signature (`SIG`)** | `HMAC-SHA256(bytes(envelope.key), preimage).hexdigest()` | Same | Same |

> **Pro tip:** Check `/srv/ch02/act4/examples/` too! You can test all three engines offline against the example files before even opening `envelope.sock`.

### Tracking `act4_chain`
Advance `ctr = 1` → `2` → `3`. Start with `chain = receipt_3.lower()`. After each accepted `SUBMIT` with signature `sig_i` (lowercase hex), update:
```python
chain = hashlib.sha256(f"{chain}:{sig_i}".encode("utf-8")).hexdigest()
```
After `ctr = 3` succeeds:
- **Save for later:** `act4_chain` (your final `chain` value) and `receipt_4` (returned by the server).

---

## Finale & Leaderboard Opt-In (`/srv/ch02/finale`, `finale.sock`)

### The Goal in Plain English
You've collected every receipt across all four acts. Now you prove you genuinely earned all of them:
1. Pick the one real row out of three candidates in `/srv/ch02/finale/attestations.log`.
2. Ask the server for a fresh `CHALLENGE` nonce (so nobody can replay an old proof).
3. Hash all 11 fields together and send `SEAL <proof>`.
4. Opt in to the Hall of Fame (`HALL OPT-IN`) and unlock Chapter 03!

### Step 1: Filter `attestations.log` (Two Independent Locks)
Each of the 3 JSON rows in `/srv/ch02/finale/attestations.log` contains `epoch`, `cand_id`, `epoch_salt`, `signer_pub`, `header_sig`, and `vault_tag`. Check **both** locks on every row:

1. **Root Signature Check:**
   - `signer_pub` must equal `/etc/edward/ch02/root.pub`.
   - Ed25519 `header_sig` must verify under `root.pub` on the NUL-separated UTF-8 string:
     `endgame/ch02/finale/attest/v1\0<epoch>\0<cand_id>\0<epoch_salt>\0<act1_tip>\0<receipt_3>\0<act4_chain>\0<receipt_4>`
2. **Vault Tag Check:**
   - Must match `HMAC-SHA256(bytes.fromhex(S_act3), f"endgame/ch02/finale/tag/v1\x00{epoch_salt}\x00{S_act2}".encode()).hexdigest()`.

Notice why **both** checks exist: one decoy row has a fake `signer_pub`, and another decoy row is signed by `root.pub` but has a bogus `vault_tag`! Only **one** row passes both checks — grab its `epoch_salt`.

### Step 2: `CHALLENGE` → `SEAL`
Open `/run/edward/ch02/finale.sock` (live PTY via `ssh -tt`):
1. Send `STEP CHALLENGE <mac>` → server returns `challenge_nonce`.
2. Compute your final 64-hex `proof` over these exact **11 NUL-separated UTF-8 fields**:
   ```python
   proof = hashlib.sha256("\x00".join([
       "endgame/ch02/finale/v1",
       player_id,
       str(epoch),
       epoch_salt,
       challenge_nonce,
       act1_tip,
       S_act2,
       S_act3,
       receipt_3,
       act4_chain,
       receipt_4,
   ]).encode("utf-8")).hexdigest()
   ```
3. Send `STEP "SEAL <proof>" <mac>` → **`OK completion`**!

### Step 3: Get Your Certificate & Opt In to the Leaderboard
- Send `STATUS` on `finale.sock` to view your signed completion certificate (you can verify `cert_sig` against `/srv/ch02/finale/cert.pub` for extra credit).
- To appear on the leaderboard, start a **fresh post-completion `OPEN`** on `finale.sock`, sign the turn with `STEP`, and send:
  ```text
  STEP HALL OPT-IN <mac>
  ```
  You'll see **`OK opted_in=1`**, and your certificate reveals the door to **Chapter 03**: **`alice@25519.ai`**!

---

## "Don't Get Locked Out" — Quick Safety Checklist

Before sending **any** `STEP` command, run through these 8 quick checks:

1. **Using `ssh -tt`?** Without a live PTY, Chapter 02 sessions are void.
2. **Converted hex keys to raw bytes?** `cap`, `receipt_2`, `S_act2`, `transcriptDigest`, `S_act3`, and `envelope.key` are all hex strings — pass `bytes.fromhex(...)`, never `.encode("utf-8")`!
3. **Updated `ROUND` and `DIGEST` after every reply?** Yesterday's MAC won't open today.
4. **Act 1:** Did you switch framing at `seq = 6` (`u16be(len)||body` → `body||0x0a`), pull `seq 6..8` from `rotated.seg.gz`, and ignore `signer-a.pub` + `mirror/`?
5. **Act 2:** Did you ignore `README` and use `±16` opposite Hadamard pairs? Did you omit the trailing newline from `transcriptDigest`?
6. **Act 3:** Did you slice `iv(12) || tag(16) || ct` (passing `ct + tag` to `AESGCM`), test all 3 pairs against `T` at *both* coordinates, and zero-pad `a0` to **64** lowercase hex chars?
7. **Act 4:** Did you run `SAMPLE` before *each* counter (`1`, `2`, `3`), include at least 2 distinct tags, and double-check `E_KV`'s UPPERCASE hex + `CRLF` vs. `E_TLV`'s deduplicated `0x1f`-joined tags + binary `u32be(ctr)`?
8. **Finale:** Did you verify *both* `root.pub` (`header_sig`) and `vault_tag` before calling `SEAL`, and remember to `OPEN` a new session afterward for `HALL OPT-IN`?
