# Technical video: "The one ZK trick that fixes online voting" (~90s)

Format: HeyGen avatar narrates; cut to screen recordings of the code + tests.
Target: #MidnightForDevs. Keep it tight, technical, and honest.

---

## Shot list + narration

**[0:00–0:12] Hook — avatar on camera**
> "Most 'private voting' apps have the same bug: nothing actually stops you from
> voting twice. I hit this myself on Midnight. Here's the zero-knowledge fix — a
> nullifier — in about 40 lines of Compact."

Screen: title card, then the `vote.compact` file scrolls into view.

**[0:12–0:35] The problem + the primitive — screen: the contract**
> "A voter proves they hold a secret key — a private witness. But we never store
> the key. Instead we store a nullifier: a one-way hash of that key."

Highlight on screen:
```
export pure circuit nullifier(sk: Bytes<32>): Bytes<32> {
  return persistentHash<Vector<1, Bytes<32>>>([sk]);
}
```
> "Same key, same hash, every time. That's the whole trick."

**[0:35–0:55] The vote — screen: the vote circuit**
Highlight:
```
const nf = myNullifier();
assert(!spentNullifiers.member(disclose(nf)), "already voted");
spentNullifiers.insert(disclose(nf), true);
```
> "Cast a vote, and the contract checks: has this nullifier been used? If yes,
> reject. If no, mark it spent and count the vote. Vote again and you produce the
> exact same nullifier — it's already spent — so you're blocked."

**[0:55–1:15] Proof it works — screen: `npm test` running green**
> "Here's the test suite: a vote lands, the nullifier is marked spent, and a
> second vote from the same identity throws 'already voted.' Different voters
> tally fine."

Show the passing tests, especially the "rejects a second vote" case.

**[1:15–1:30] The honest part — avatar on camera**
> "One thing most demos skip: the tallies are public, and you can see which
> nullifier voted which way. What's private is your real identity — only a hash
> is ever stored. So this is anonymous eligibility and one-vote-per-person, not a
> secret ballot. Nullifiers are the building block; code's linked below."

End card: repo link + `#MidnightForDevs #Compact`.

---

## Screen-recording checklist
- `vote.compact` open, syntax-highlighted, dark theme.
- `npm test` run live so the green checks land on camera (the "rejects a second
  vote" line is the money shot).
- Optional live clip: deploy on Preview and cast a vote in the CLI, then try to
  vote again and show the on-chain rejection.

## HeyGen tips
- Split the narration into the 5 blocks above as separate scenes so the avatar
  pacing matches each screen cut.
- Keep sentences short — HeyGen reads punchy lines more naturally than long ones.
- Put the repo URL on the end card as text, not just in narration.
