import { VoteSimulator, deriveNullifier, logger } from "./simulators/simulator.js";
import { describe, it, expect } from "vitest";
import * as utils from "./utils/utils";

// Coin public key used only as deployment plumbing (voting is witness-based).
export const deployerCoinPublicKey = utils.toHexPadded("deployer");

const skDeployer = utils.randomBytes(32);
const skAlice = utils.randomBytes(32);
const skBob = utils.randomBytes(32);
const skCarol = utils.randomBytes(32);

const aliceNf = deriveNullifier(skAlice);

function newPoll(): VoteSimulator {
  const sim = VoteSimulator.deploy(skDeployer);
  sim.registerUser("alice", skAlice);
  sim.registerUser("bob", skBob);
  sim.registerUser("carol", skCarol);
  return sim;
}

describe("Anonymous Vote (nullifiers)", () => {
  it("deploys with an empty tally", () => {
    const l = newPoll().getLedger();
    expect(l.yesVotes).toEqual(0n);
    expect(l.noVotes).toEqual(0n);
    expect(l.totalVotes).toEqual(0n);
    logger.info({ section: "Initial State", total: l.totalVotes });
  });

  it("records a yes vote and marks the nullifier spent", () => {
    const sim = newPoll();
    const l = sim.as("alice").vote(true);
    expect(l.yesVotes).toEqual(1n);
    expect(l.noVotes).toEqual(0n);
    expect(l.totalVotes).toEqual(1n);
    expect(sim.as("alice").hasVoted(aliceNf)).toBe(true);
  });

  it("rejects a second vote from the same identity (the nullifier is spent)", () => {
    const sim = newPoll();
    sim.as("alice").vote(true);
    expect(() => sim.as("alice").vote(false)).toThrow("already voted");
    // tally unchanged by the rejected attempt
    const l = sim.getLedger();
    expect(l.yesVotes).toEqual(1n);
    expect(l.noVotes).toEqual(0n);
    expect(l.totalVotes).toEqual(1n);
  });

  it("counts distinct voters correctly across yes and no", () => {
    const sim = newPoll();
    sim.as("alice").vote(true);
    sim.as("bob").vote(false);
    sim.as("carol").vote(true);
    const l = sim.getLedger();
    expect(l.yesVotes).toEqual(2n);
    expect(l.noVotes).toEqual(1n);
    expect(l.totalVotes).toEqual(3n);
  });

  it("does not reveal identity: an unused nullifier reads as not-voted", () => {
    const sim = newPoll();
    sim.as("alice").vote(true);
    const bobNf = deriveNullifier(skBob);
    expect(sim.as("bob").hasVoted(bobNf)).toBe(false);
  });
});
