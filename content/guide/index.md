---
title: "Field Guide"
subtitle: "Before you knock on 25519.ai — keys, tools, sockets, and survival rules for all eight chapters."
description: "Getting started guide for ZAILGO (25519.ai): SSH key setup, player_id derivation, Python environment, socket etiquette, and safety rules."
math: true
---

> **Read this first.** Every puzzle on `25519.ai` binds its parameters, receipts, and secrets uniquely to your Ed25519 SSH key. You cannot copy-paste someone else's hex answers — these guides teach the math, traps, and offline verification workflows so you can clear every stage cleanly on your own account.

---

## 1. What Is `25519.ai` (ZAILGO)?

`25519.ai` (`edward-04`) is an eight-chapter applied cryptography challenge accessed entirely over SSH. Each chapter lives behind its own SSH user on `25519.ai` and unlocks only after you complete the previous chapter's finale:

| Chapter | Door | Focus | Status |
| :---: | --- | --- | :---: |
| **I** | `ssh 25519.ai` | Ed25519 nonce reuse, Winternitz chains, visual XOR, Merkle bisection, Schnorr forgery, Shamir curve | [Open →](/chapters/01/) |
| **II** | `ssh -tt shamir@25519.ai` | HMAC ratchet, tampered ledger, Hadamard oracle, HKDF + AES-GCM, lying custodian, canonicalization | [Open →](/chapters/02/) |
| **III** | `ssh -tt alice@25519.ai` | 18-round SHA-256 collision, reversible Toffoli circuit, Fermat VDF + commit packing, binary-field folding, 40D CVP + 140D Arena | [Open →](/chapters/03/) |
| **IV** | `ssh -tt bob@25519.ai` | 4×16-QAM knock, RISC-V Keccak VM, class-group relation, ML-KEM-768 oracle, 96D phason lattice, hybrid PQ `age` + 160D Arena | [Open →](/chapters/04/) |
| **V** | `ssh -tt rivest@25519.ai` | 4×16-QAM knock, Hayes AT modem & BBS triage, kinetic VT520 snow scope, stereo `L−R` cancellation, RV64IM QMF + depth-6 WPM | [Open →](/chapters/05/) |
| **VI–VIII** | *Sealed* | Future chapters — will be added here as each seal breaks | *Sealed* |

---

## 2. SSH Identity & Host Verification

### Generate and back up a dedicated Ed25519 key

Use a plain `ssh-ed25519` key (no FIDO/hardware-only extensions required) and **back it up immediately**. If you lose this private key, your progress on `edward-04` cannot be recovered.

```bash
ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519 -C "zailgo"
chmod 600 ~/.ssh/id_ed25519
```

### Verify the server fingerprint on first connect

When SSH asks you to trust `25519.ai`, compare against the public seal published on the `25519.ai` landing page:

```text
Host fingerprint: SHA256:niVFnEro/QYRCM8SbdJSuZJ48G11hCmwJPodt5eks/0
Host public key:  ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIOQe8CYOm+0DqnMH4c2b2p+b+v0uVkvcP48N/rJS43OB
Key exchange:     mlkem768x25519-sha256
```

### Compute your `player_id`

Starting in Chapter 02, several stages ask for your **SSH Player ID**, defined as `SHA-256(wire_pubkey)` — the SHA-256 digest of the base64-decoded middle field in `~/.ssh/id_ed25519.pub`:

```python
import base64, hashlib, pathlib

pub_line = pathlib.Path("~/.ssh/id_ed25519.pub").expanduser().read_text().strip()
wire_pubkey = base64.b64decode(pub_line.split()[1])
player_id = hashlib.sha256(wire_pubkey).hexdigest()
print("player_id =", player_id)
```

Save this 64-character hex string in a local notes file; you'll reuse it in Chapters 02, 03, and beyond.

---

## 3. Local Toolkit Setup

Everything in Chapters 01–05 can be solved comfortably from a standard laptop using Python 3.9+ and a few small tools:

```bash
python3 -m venv ~/.venvs/zailgo
source ~/.venvs/zailgo/bin/activate
pip install cryptography numpy
```

- **`cryptography`** — RFC 8032 Ed25519 signature verification, HKDF-SHA256, and AES-256-GCM (Chapters 01–04).
- **`numpy`** — Linear least-squares for the Chapter 02 Hadamard oracle and floating-point Babai rounding in Chapter 03–04 lattice stages.
- **Recommended for Chapters 03–05:**
  - **`gmpy2` or C + `libgmp`** (`brew install gmp`) — speeds up 2048-bit Wesolowski VDF squarings (`T = 2,500,000` in Ch03; `T = 45,000,000` in Ch04 Strata I–IV) from ~15 minutes to ~35 seconds.
  - **`fplll` / `fpylll`** (`brew install fplll`) — BKZ lattice reduction for Chapter 04 Strata II & IV (and optional 140D / 160D Launch Arenas).
  - **`age` v1.3+** (`brew install age`) — hybrid post-quantum `age-keygen -pq` (`mlkem768x25519`) for the Chapter 04 Topdoor finale.
  - **`ffmpeg` & a C compiler (`clang`/`gcc`) or `qemu-riscv64`** — audio/QAM extraction and fast `RV64IM` emulation for Chapters 04–05.

---

## 4. Speaking to `edward-04` Sockets

Inside the server (`edwardd`), puzzles are exposed as Unix domain sockets under `/run/edward/` and interacted with using `nc -U`:

- **Chapter 01 (`ssh 25519.ai`):** Supports both interactive sessions and single-command exec mode:
  ```bash
  ssh -i ~/.ssh/id_ed25519 25519.ai 'nc -U /run/edward/intake.sock "STATUS"'
  ```
- **Chapter 02 onward (`shamir@`, `alice@`, `bob@`, `rivest@`):** Requires a **live interactive PTY** (`ssh -tt`). Commands sent outside a live terminal are rejected; Chapters 02–04 use the chained **`STEP <payload> <mac>`** ratchet, while Chapter 05 exposes a simulated `14400 bps` Hayes AT modem relay at `/run/edward/ch05/modem.sock`.

```python
import hashlib, hmac

def sign_step(chapter: str, cap_hex: str, nonce: str, round_num: int, digest: str, payload: str) -> str:
    """Sign one turn for ch02, ch03, ch04, ..."""
    key = bytes.fromhex(cap_hex)
    msg = "\x00".join([
        f"endgame/{chapter}/step/v1",
        nonce,
        str(round_num),
        digest,
        payload,
    ]).encode("utf-8")
    return hmac.new(key, msg, hashlib.sha256).hexdigest()
```

Each accepted `STEP` returns a new `ROUND` and `DIGEST` that you **must** feed into the next turn.

---

## 5. Five Golden Rules of Survival

1. **Read the man pages and `ls -la` every directory.**
   Manual pages live in `/opt/edward/docs/` and contain exact byte layouts and domain tags. In Chapter 01, `find /` intentionally omits hidden files — always check directories with `ls -la`.
2. **Verify everything against `root.pub` first.**
   From Chapter 02 onward, the server plants decoy files signed by rogue keys (`signer-a.pub`, `alt-signer.pub`, misleading `README` files, incomplete `mirror/` directories). Only trust files whose Ed25519 signature verifies under `/etc/edward/chXX/root.pub`.
3. **Hex vs. raw bytes is the #1 source of bugs.**
   Whenever a spec writes `bytes(key)` or `raw32`, pass `bytes.fromhex(x)`. Whenever it writes `hex` or `ascii`, pass `.encode("ascii")` / `.encode("utf-8")`. Never mix the two.
4. **Verify every final answer 100% offline before sending.**
   A bad `STEP` MAC (`ERR bad-mac`) costs 0 budget, but a **valid MAC carrying a wrong final submission** (`SUBMIT`, `COMMIT`, `SEAL`, `SETTLE`) can **hard-lock an act immediately** or trigger a 5-minute cooldown.
5. **Save every receipt and opt in after completion.**
   Keep a local JSON/notes file of every chapter's receipts, tips, and secrets — later acts and finales almost always bind back to earlier receipts. After `OK completion`, open a fresh session on the finale socket and run `HALL OPT-IN` to record your mark on `25519.ai`.

---

## 6. Ready? Start at the First Door

Head into **[Chapter 01 — Edward](/chapters/01/)**, or return to the **[eight seals index](/)**.
