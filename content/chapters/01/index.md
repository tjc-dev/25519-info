---
title: "Chapter 01 — Edward"
chapter: 1
door: "ssh 25519.ai"
acts: "Intake I–II · Vault · Optics · Witness · Gates · Finale"
subtitle: "Ed25519 nonce reuse, Winternitz hash chains, visual XOR, Merkle bisection, a broken Schnorr gate, and a 6-point Shamir curve."
status: "solved"
math: true
weight: 1
---

![ZAILGO Chapter 01 — The Complete Roadmap](images/01_roadmap.jpg)

## Quick Overview: How Chapter 01 Works

Chapter 01 starts at **`25519.ai`** — a minimal landing page showing a host fingerprint and `ssh-ed25519` key. Connect with a modern OpenSSH client using a plain Ed25519 key:

```bash
ssh -i ~/.ssh/id_ed25519 25519.ai
```

> **Back up `~/.ssh/id_ed25519`!** The server (`edward-04`, running a custom shell called `edwardd`) binds all progress permanently to this key — if you lose it, it cannot be recovered.

You can run most commands directly in exec mode (`ssh -i ~/.ssh/id_ed25519 25519.ai "cat /opt/edward/docs/vault.1"`), and talk to internal services ("sockets") with:
```bash
ssh -i ~/.ssh/id_ed25519 25519.ai 'nc -U /run/edward/intake.sock "STATUS"'
```
*(Pro tip: `find /` on `edward-04` intentionally skips a couple of hidden files like `plate-b.pbm` and `.quarantine/intake.seal` — always use `ls -la` when inspecting folders!)*

Chapter 01 has **two parallel tracks** that converge at the Finale (`custody.sock`):
1. **The Intake Track (`intake.sock`):** Clear **Act I** (Attribution Seal) to unlock `/srv/archive`, then clear **Act II** (Scalar Recovery) to clear custody.
2. **The Four Custody Shares (`x = 1..4`):** Solve four independent mini-puzzles — **Vault**, **Optics**, **Witness**, and **Gates** — in any order.
3. **The Finale (`custody.sock`):** Combine your four answers (`x = 1..4`) with two custodian shares (`x = 5, 6`) to recover `P(0)`, submit `SEAL`, and optionally run `HALL OPT-IN` to appear on the public leaderboard.

---

## Before You Start: 6 Crypto Concepts in Plain English

| Term | Plain-English Analogy | Where Chapter 01 Uses It |
| --- | --- | --- |
| **Ed25519 & Scalars (`a·B = Y`)** | Think of `B` as a fixed starting point on a giant curved clock (`Curve25519`). Multiplying `B` by a secret number `a` (your private key) jumps to a public point `Y` (your public key). Going forward (`a → Y`) is instant; going backward (`Y → a`) is impossible — *unless the signer makes a mistake!* | Intake Acts I & II, Witness leaf check, and Gate-2 Schnorr exploit. |
| **Nonce Reuse** | Every signature picks a fresh one-time secret number `r` (a "nonce"). Reusing the *same* `r` on two different messages turns an unbreakable signature into two middle-school equations with two unknowns — letting you solve directly for the private key `a`! | Intake Act II (cracking `archive.pub`'s secret scalar). |
| **One-Way Hash Chain (Winternitz)** | Imagine a 15-rung ladder where you can always climb **up** one rung by hashing (`SHA-256`), but can never climb **down**. If someone reveals rung 3, you can compute rungs 4, 5, ..., 15 yourself without knowing the secret bottom rung! | Vault (`x = 1`): forging `DECOMMISSION` from two harmless `AUDIT:` signatures. |
| **Visual Cryptography (XOR)** | Two sheets of random-looking black-and-white TV static that hide a message: lay them on top of each other with **XOR** (flip a pixel where the two sheets differ) and crisp text magically appears. | Optics (`x = 2`): decoding `plate-a.pbm` and `plate-b.pbm`. |
| **Merkle Tree** | A pyramid of fingerprints: every pair of records gets hashed together, then pairs of hashes get hashed together, all the way up to one single **root** fingerprint at the top. If two pyramids have different roots, you can binary-search down to the exact tampered record in `log₂(N)` steps! | Witness (`x = 3`): finding 1 forged leaf out of 128 in just 14 queries. |
| **Shamir Secret Sharing (Curve Interpolation)** | Just as 2 points uniquely draw a straight line, **6 points** uniquely draw a degree-5 curve. Plugging `x = 0` into that curve reveals the hidden master secret `P(0)`. | Finale: combining your 4 answers (`x = 1..4`) + 2 custodian shares (`x = 5, 6`). |

---

## Track 1 — Intake Act I & Act II (`/run/edward/intake.sock`)

![Chapter 1 Intake: Attribution and Nonce-Reuse Crack](images/02_intake_acts.jpg)

### Act I: Attribution Seal (Unlocking `/srv/archive`)

**The Goal:** `/var/spool/edward/dispatch.log` holds 10 retained dispatch copies (`id<TAB>desk<TAB>body<TAB>signature`). Nine of them are corrupted or forged; **only one** has a valid Ed25519 signature under `/etc/edward/archive.pub`.

**Traps to avoid:**
- **Never submit `/var/spool/edward/.quarantine/intake.seal`!** It is a deliberate booby trap that triggers an instant 5-minute cooldown.
- **Don't waste your `verify` oracle quota** (you only get 8 calls total — and `/opt/edward/docs/calibration.txt` is flavor text that doesn't even verify!). Just verify all 10 copies offline in Python using `cryptography` (standard RFC 8032 Ed25519).

**Step-by-Step Recipe:**
1. Pull `/etc/edward/archive.pub`, `/var/spool/edward/dispatch.log`, and the live `intake nonce` from `nc -U /run/edward/intake.sock "STATUS"`.
2. For each row in `dispatch.log`, build the exact frame bytes (as shown in `calibration.txt`):
   ```python
   frame = f"{row_id}\x00{desk}\x00{body}\n".encode("utf-8")
   ```
3. Test `Ed25519PublicKey.from_public_bytes(bytes.fromhex(archive_pub)).verify(bytes.fromhex(sig), frame)` on all 10 rows. Exactly **one** row passes!
4. Compute the Attribution Seal:
   ```python
   import hashlib, hmac
   attr_digest = hashlib.sha256(frame).digest()  # raw 32 bytes!
   seal = hmac.new(bytes.fromhex(intake_nonce), attr_digest, hashlib.sha256).hexdigest()
   ```
5. Send `SUBMIT ATTRIBUTION <seal>` to `/run/edward/intake.sock` → **`OK archive opened`**! `/srv/archive` is now readable.

---

### Act II: Scalar Recovery (The Reused-Nonce Crack)

**The Goal:** Inside the newly unlocked `/srv/archive`, you'll find two files signed by `archive.pub`:
- `pre-cutover/reel.bin` — binary format starting with magic `EA01`, then repeated `u16be(body_len) || body || R(32 bytes) || s(32 bytes)`.
- `post-cutover/journal.log` — tab-separated lines with detached signatures.

**The Sneaky Byte-Order Trap:** Check `/var/log/edwardd.log.1.gz` (`zcat`):
> *"cutover complete; old point bytes written most-significant-first. New logger preserves wire order."*

That single sentence is pure gold: every 32-byte commitment point `R` in **`pre-cutover/reel.bin` is byte-reversed**! Reverse `R` (`R = R[::-1]`) for every `reel.bin` record before checking signatures or comparing against `journal.log`.

**Step-by-Step Recipe:**
1. Parse `reel.bin` (reversing every `R`) and `journal.log` (keeping `R` as-is). Verify each signature offline under `archive.pub` (ignore the one invalid decoy row in `journal.log`).
2. Look for **two valid signatures** (one from `reel.bin`, one from `journal.log`) that share the **exact same 32-byte point `R`** over two different message bodies `M1 != M2`!
3. Recover the private scalar `a` with simple modular subtraction:
   ```python
   import hashlib

   L = 2**252 + 27742317777372353535851937790883648493  # Ed25519 group order
   A = bytes.fromhex(archive_pub_hex)

   k1 = int.from_bytes(hashlib.sha512(R + A + M1).digest(), "little") % L
   k2 = int.from_bytes(hashlib.sha512(R + A + M2).digest(), "little") % L
   s1 = int.from_bytes(s1_bytes, "little")
   s2 = int.from_bytes(s2_bytes, "little")

   # Because s1 = r + k1*a (mod L) and s2 = r + k2*a (mod L), subtracting cancels r!
   a = ((s1 - s2) * pow((k1 - k2) % L, -1, L)) % L
   scalar_hex = a.to_bytes(32, "little").hex()
   ```
4. **Sanity check offline:** Verify that `a * B` (scalar multiplication by the Ed25519 basepoint `B`) encodes to the exact 32 bytes of `archive.pub`!
5. **Format gotcha:** Submit `a` as **32 unsigned little-endian bytes** strictly below `L` (submitting `a + L` triggers an instant cooldown!).
   Send `SUBMIT SCALAR <scalar_hex>` to `/run/edward/intake.sock` → **`OK custodian cleared`**!

---

## Track 2 — The Four Custody Shares (`x = 1..4`)

You can solve these four puzzles in any order — just save the four 64-hex answers carefully for the Finale!

### Share `x = 1`: Vault (`/run/edward/vault.sock`) — One-Way Hash-Chain Forgery

![Vault (x=1): Forging One-Way Hash Chains](images/03_vault_chains.jpg)

**The Goal:** Run `VAULT` on `vault.sock`. You get `epoch`, `pubseed`, 23 public chain endpoints (at rung `15`), and a restricted target order: `DECOMMISSION:EDWARD:<nonce>`. You need to forge a valid 23-chain signature on that `DECOMMISSION` order — **without** ever calling `SIGN DECOMMISSION:...` (which triggers `ALARM restricted-order` + a 5-minute cooldown!).

**How the Hash Chains Work:**
- Any message gets converted into **23 digits** (each `0..15`):
  - First 20 digits = the 20 hex nibbles (high nibble first) of the first 10 bytes of `SHA-256(b"endgame/ch01/p03/msg\x00" + bytes.fromhex(pubseed) + msg.encode())`.
  - Last 3 digits = 3 big-endian hex nibbles of the checksum `sum(15 - d for d in first_20)`.
- Each chain steps **forward** from rung `n` to `n + 1` via:
  ```python
  def step(pubseed_bytes: bytes, chain: int, n: int, val: bytes) -> bytes:
      return hashlib.sha256(
          b"endgame/ch01/p03/chain\x00" + pubseed_bytes + bytes([chain, n]) + val
      ).digest()
  ```
- You are allowed **2 harmless `SIGN AUDIT:<text>` calls per epoch** (a 3rd rotates the epoch cleanly; **don't** sign the same message twice — duplicates consume a slot!).

**The Winning Trick (Takes ~3 Seconds Offline!):**
Because you can always hash *forward* (`n → n+1`), you only need two `AUDIT:` messages whose digits `d1` and `d2` satisfy `min(d1[i], d2[i]) <= target_digit[i]` on **all 23 chains**!
1. Loop `k = 0, 1, 2, ...` offline in Python, computing the 23 digits of `AUDIT:<k>` until you find a pair `(m1, m2)` that covers every target digit (`min(d1[i], d2[i]) <= target[i]` for all `i in 0..22`).
2. Call `SIGN AUDIT:<m1>` and `SIGN AUDIT:<m2>` on `vault.sock`.
3. **Self-check offline:** For each chain `i`, verify that advancing your disclosed value from `d` to `15` lands on the public chain value from `VAULT`!
4. Now advance the smaller disclosed value on each chain `i` forward to `target_digit[i]`, and send:
   `DECOMMISSION <epoch> <v0,v1,...,v22>`
   → Save the returned **Vault Receipt** (`x = 1`)!

---

### Share `x = 2`: Optics (`/var/spool/optics/`, `custody.sock`) — XOR Plates

![Optics (x=2) and Gates (x=4): XOR Plates and the Broken Schnorr Gate](images/04_optics_gates.jpg)

**The Goal:** Download `/var/spool/optics/plate-a.pbm` and `/var/spool/optics/plate-b.pbm` (both are `160×10` black-and-white P1 PBM grids; remember `find /` hides `plate-b.pbm` so check with `ls -la`!).

**The Trap:** `/var/spool/optics/README` casually writes `dark = a OR b`, which turns the image into unreadable noise. In reality, the two plates stack with **XOR (`a ^ b`)**!

**Step-by-Step Recipe:**
1. Parse both `160×10` bit grids and compute `out[r][c] = plate_a[r][c] ^ plate_b[r][c]`.
2. Notice every `2×2` pixel block is 100% uniform (all 0s or all 1s) — downsample by 2× to get an `80×5` grid containing **20 crisp hex characters** in a classic `3×5` pixel font (each glyph is 3 columns wide with a 1-column gap).
3. Read the 20 lowercase hex characters carefully (pay special attention to `b` vs. `d` — `b` has a middle horizontal bar `##./#.#/##./#.#/##.`, while `d` is open in the middle `##./#.#/#.#/#.#/##.`).
4. Compute the optical seal:
   ```python
   optical_seal = hashlib.sha256(f"endgame/v2/p04/{payload}".encode()).hexdigest()
   ```
5. Send `MOIRE <optical_seal>` to `/run/edward/custody.sock` → **`OK`**! Save **`optical_seal`** (`x = 2`)!

---

### Share `x = 3`: Witness (`/run/edward/witness-{a,b}.sock`) — Merkle Tree Binary Search

![Witness (x=3): Hunting the Liar in a Merkle Tree](images/05_witness_merkle.jpg)

**The Goal:** Two witnesses (`witness-alpha` and `witness-beta`, served on `witness-a.sock` and `witness-b.sock` — ignore `witness-legacy.sock`) disagree on the root hash of a 128-leaf transparency log. One is honest, one forged a single leaf. You must identify which witness lied and which leaf index (`0..127`) was tampered — while staying under the **20 distinct valid query budget** (query #21 triggers `ALARM audit-query-budget` + 5-min cooldown!).

**The Winning Trick (Binary Search in 14 Queries):**
A 128-leaf binary tree has `log₂(128) = 7` levels (`level = 6` down to `level = 0`).
1. Run `HEADS` to see the two root hashes (`witness-alpha` and `witness-beta`).
2. Start at `idx = 0`. For `level = 6, 5, 4, 3, 2, 1, 0`:
   - Query `SUBTREE <level> <2*idx>` (the **left** child) on **both** `witness-a.sock` and `witness-b.sock` (2 queries per level × 7 levels = **14 queries total**!).
   - If the two left subtrees **differ**, the bad leaf is on the left → set `idx = 2*idx`.
   - If the two left subtrees **match**, the bad leaf *must* be on the right (no need to query the right child!) → set `idx = 2*idx + 1`.
3. After level 0, `idx` is the exact divergent leaf! Query `LEAF <idx>` on both `witness-a.sock` and `witness-b.sock` (`+2 = 16` queries total — safely under 20!).
4. **How to tell which witness is the liar:** The custody log stores compressed Ed25519 points. Try decompressing both returned 32-byte leaves as Ed25519 curve points (`-x^2 + y^2 = 1 + d·x^2·y^2 mod p`) — **only the honest witness's leaf is a valid point on the curve**!
5. **Watch the socket-to-name mapping!** Confirm which root (`witness-alpha` vs. `witness-beta` from `HEADS`) belongs to the liar, compute:
   ```python
   witness_seal = hashlib.sha256(
       f"endgame/v2/p05/{liar}:{leaf_idx}:{honest_root}:{forged_root}".encode()
   ).hexdigest()
   ```
6. Send `SEAL <witness_seal>` on the witness socket → **`OK`**! Save **`witness_seal`** (`x = 3`)!

---

### Share `x = 4`: Gates (`/run/edward/attest.sock`) — Exploiting the Defective Schnorr Gate

**The Goal:** Read `/opt/edward/gates.txt` and `/var/log/custody/README.gates`. The server runs four Schnorr proof verifiers (`gate-1` through `gate-4`), each checking:
$$s \cdot B = R + c \cdot Y$$
Normally, you cannot pass this check without knowing the secret key behind `Y`, because the challenge `c` hashes `R` — changing `R` scrambles `c` unpredictably.

**The Bug in `gate-2`:** Look at `/opt/edward/gates.txt`:
- `gate-1`, `gate-3`, `gate-4` all hash `R` into `c` → **DO NOT TOUCH** (failing on a sound gate triggers `ALARM gate-intrusion` + 5-min cooldown!).
- **`gate-2`** hashes the fixed 2-byte constant **`0x0002` instead of `R`**!

Because `c` no longer depends on `R`, you can forge a valid proof in **3 lines of math**:
1. Fetch a fresh `nonce`, `Y`, and `context` for `gate-2` via `nc -U /run/edward/attest.sock "GATES"`.
2. Compute `c` **first**!
   > **CRITICAL TRAP:** In `len(nonce) || nonce`, the server hashes `nonce` as its **64-character lowercase ASCII hex string** (`len = 64`), **NOT** as 32 decoded raw bytes!
   ```python
   import hashlib, struct

   def lp(b: bytes) -> bytes:
       return struct.pack(">I", len(b)) + b

   preimage = (
       b"endgame/ch01/p06/gate-2\x00"
       + b"\x00\x02"
       + bytes.fromhex(Y_hex)
       + lp(context.encode("utf-8"))
       + lp(nonce_hex.encode("ascii"))  # 64-byte ASCII hex string!
   )
   c = int.from_bytes(hashlib.sha512(preimage).digest(), "little") % L
   ```
3. Pick **any fresh random scalar `s`** (`1 <= s < L` — never reuse a historical `R` from `transcripts.log`, or you'll trip `ALARM gate-replay`!), and solve backwards on Curve25519:
   $$R = s \cdot B - c \cdot Y$$
4. Encode `R` (32-byte compressed Ed25519 point hex) and `s` (32-byte little-endian hex), and send `ATTEST gate-2 <R-hex> <s-hex>` to `attest.sock` → save the returned **Attest Token** (`x = 4`)!

---

## Finale & Leaderboard Opt-In (`/run/edward/custody.sock`)

![Chapter 1 Finale: 6-Point Curve Interpolation](images/06_finale_curve.jpg)

Once **Intake Acts I & II are cleared** and you have all **4 answers (`x = 1..4`)**:

1. Query `nc -U /run/edward/custody.sock "SHARES"` to get the two custodian points `y_5` (`x = 5`) and `y_6` (`x = 6`).
2. Build your 6 points `(x, y)` over the Curve25519 prime field `p = 2^255 - 19`:
   - **For `x = 1..4` ONLY** (in this exact order: `1=vault_receipt`, `2=optical_seal`, `3=witness_seal`, `4=attest_token`):
     ```python
     y_x = int.from_bytes(
         hashlib.sha256(f"endgame/ch01/share/{x}\x00{answer_hex}".encode("ascii")).digest(),
         "big",
     ) % p
     ```
   - **For `x = 5` and `x = 6`:** **DO NOT HASH THEM!** Use the exact `y` integers from `SHARES` directly (`int(y_hex, 16) % p`). *(Double-hashing `x = 5, 6` is the #1 Finale mistake!)*
3. Run Lagrange interpolation at `x = 0` mod `p` to recover `P(0)`:
   ```python
   import hashlib

   p = 2**255 - 19
   points = [
       (1, y1), (2, y2), (3, y3), (4, y4),
       (5, int(y5_hex, 16)), (6, int(y6_hex, 16)),
   ]

   p0 = 0
   for i, (xi, yi) in enumerate(points):
       num, den = 1, 1
       for j, (xj, _) in enumerate(points):
           if i != j:
               num = (num * (-xj)) % p
               den = (den * (xi - xj)) % p
       p0 = (p0 + yi * num * pow(den, -1, p)) % p

   p0hex = f"{p0:064x}"
   finale_seal = hashlib.sha256(f"endgame/v2/finale/{p0hex}".encode("ascii")).hexdigest()
   ```
4. Send `SEAL <finale_seal>` to `/run/edward/custody.sock` → **`OK completion`**! You'll receive a signed completion certificate (verifiable against the `25519.ai` homepage seal key).
5. Send `HALL OPT-IN` to `/run/edward/custody.sock` to record your completion on the public `25519.ai` leaderboard, then continue on to **Chapter 02 (`shamir@25519.ai`)**!

---

## "Don't Trip an Alarm" — Chapter 1 Safety Checklist

1. **Never submit `/var/spool/edward/.quarantine/intake.seal`** — instant 5-minute cooldown.
2. **Reverse `R` (`R[::-1]`) for every entry in `pre-cutover/reel.bin`** — the old logger wrote point bytes MSB-first.
3. **Verify `a·B == archive.pub` offline and submit `a < L` in little-endian** — submitting `a + L` triggers an instant cooldown.
4. **Never call `SIGN DECOMMISSION:...` on `vault.sock`** — only sign two *distinct* `AUDIT:` messages per epoch and walk forward offline.
5. **Stack `plate-a.pbm` and `plate-b.pbm` with XOR (not OR)** — double-check `b` vs. `d` in the 3×5 font.
6. **Binary-search Witness using left children only (`14` subtree + `2` leaf = `16` queries)** — stay safely under the 20-query alarm.
7. **Only attack `gate-2` on `attest.sock`**, hash `nonce` as its **64-char ASCII hex string**, and generate a fresh random `s` so `R` is never a historical replay.
8. **Never hash custodian shares `x = 5` and `x = 6`** during Finale Lagrange interpolation — only hash `x = 1..4`!
