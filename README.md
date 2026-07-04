# Anonymous Vote (nullifiers on Midnight)

A yes/no poll where each eligible identity can vote exactly once — without ever
putting that identity on-chain. It's a small, self-contained Compact contract
built to show off one specific zero-knowledge primitive: the **nullifier**.

## The idea in one line

Prove "I'm allowed to act, and I haven't acted before" without revealing which
actor you are.

## How it works

A voter proves control of a secret key (a private witness). When they vote, the
contract records only a **nullifier**:

```
nullifier = persistentHash(secretKey)
```

That's a one-way hash. It's deterministic, so if the same person votes again
they produce the *same* nullifier — which is already marked spent, so the second
vote is rejected. The secret key itself is never disclosed, and the nullifier
reveals nothing about who they are.

That single trick — a spent-marker that's unlinkable to a real identity — is how
you get one-person-one-vote, anonymous claims, anti-double-spend, and a dozen
other patterns.

## Honest scope (read this part)

Most "private voting" demos oversell it, so here's the straight version:

- **Private:** your real identity. Only a hash is ever stored on-chain, and the
  hash tells an observer nothing about who you are.
- **Public:** the running tallies, and the fact that a given nullifier voted yes
  or no.

So this is **anonymous eligibility + double-vote protection**, not a secret
ballot. A fully secret tally (where nobody can see how any ballot went) needs
homomorphic counting or a mixnet — a bigger, different design. This contract is
deliberately honest about which guarantee it provides.

## Concepts demonstrated

- **Witnesses:** the secret key is a private input that never touches the ledger.
- **Nullifiers:** `persistentHash(secretKey)` as a one-way, unlinkable spent-marker.
- **`disclose()`:** the explicit "make this public" you write when a
  witness-derived value (the nullifier) is recorded on-chain.
- **Public tallies vs. private identity:** selective disclosure in a form people
  actually understand — an election.

## Layout

```
contract/
  src/
    vote.compact         the contract
    witnesses.ts         private state + the localSecretKey witness
    index.ts             package entry point
    test/                simulator + Vitest suite
```

## Run it

You'll need the Midnight Compact toolchain (`compact` on your PATH).

```
cd contract
npm install
npm run compact     # compiles vote.compact -> src/managed/vote
npm test            # runs the Vitest suite
```

The tests cover the whole story: a vote lands, the nullifier is marked spent, a
second vote from the same identity is rejected, and distinct voters tally
correctly.

## Why I built this

I previously shipped a public poll on Midnight, and a reviewer rightly pointed
out it couldn't stop someone from voting twice, and its "private" framing
oversold it. This is the honest fix: nullifiers give you one-vote-per-identity
with real anonymity, and the README says exactly what is and isn't private. It's
meant as a clean, reusable reference for the nullifier pattern.
