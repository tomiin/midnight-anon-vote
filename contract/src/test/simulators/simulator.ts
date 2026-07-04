import { createLogger } from "../../logger.js";
import { LogicTestingConfig } from "../../config.js";
import { deployerCoinPublicKey } from "../vote.test.js";

import {
  Contract,
  type Ledger,
  ledger,
  pureCircuits
} from "../../managed/vote/contract/index.js";
import {
  type VotePrivateState,
  createVotePrivateState,
  witnesses
} from "../../witnesses.js";

import {
  type CircuitContext,
  QueryContext,
  sampleContractAddress,
  createConstructorContext,
  CostModel,
  CircuitResults,
  ContractAddress
} from "@midnight-ntwrk/compact-runtime";

const config = new LogicTestingConfig();
export const logger = await createLogger(config.logDir);

export const deriveNullifier = (secretKey: Uint8Array): Uint8Array =>
  pureCircuits.nullifier(secretKey);

export class VoteSimulator {
  readonly contract: Contract<VotePrivateState>;
  circuitContext: CircuitContext<VotePrivateState>;
  userPrivateStates: Record<string, VotePrivateState>;
  updateUserPrivateState: (newPrivateState: VotePrivateState) => void;
  contractAddress: ContractAddress;

  constructor(privateState: VotePrivateState) {
    this.contract = new Contract<VotePrivateState>(witnesses);
    this.contractAddress = sampleContractAddress();
    const {
      currentPrivateState,
      currentContractState,
      currentZswapLocalState
    } = this.contract.initialState(
      createConstructorContext(privateState, deployerCoinPublicKey)
    );
    this.circuitContext = {
      currentPrivateState,
      currentZswapLocalState,
      currentQueryContext: new QueryContext(
        currentContractState.data,
        this.contractAddress
      ),
      costModel: CostModel.initialCostModel()
    };
    this.userPrivateStates = { ["deployer"]: currentPrivateState };
    this.updateUserPrivateState = (_n: VotePrivateState) => {};
  }

  static deploy(deployerSecretKey: Uint8Array): VoteSimulator {
    return new VoteSimulator(createVotePrivateState(deployerSecretKey));
  }

  registerUser(name: string, secretKey: Uint8Array): void {
    this.userPrivateStates[name] = createVotePrivateState(secretKey);
  }

  private buildTurnContext(
    currentPrivateState: VotePrivateState
  ): CircuitContext<VotePrivateState> {
    return { ...this.circuitContext, currentPrivateState };
  }

  private updateUserPrivateStateByName =
    (name: string) =>
    (newPrivateState: VotePrivateState): void => {
      this.userPrivateStates[name] = newPrivateState;
    };

  as(name: string): VoteSimulator {
    const ps = this.userPrivateStates[name];
    if (!ps) throw new Error(`No private state for '${name}'. Register them first.`);
    this.circuitContext = this.buildTurnContext(ps);
    this.updateUserPrivateState = this.updateUserPrivateStateByName(name);
    return this;
  }

  public getLedger(): Ledger {
    return ledger(this.circuitContext.currentQueryContext.state);
  }

  private updateStateAndGetLedger<T>(
    results: CircuitResults<VotePrivateState, T>
  ): Ledger {
    this.circuitContext = results.context;
    this.updateUserPrivateState(results.context.currentPrivateState);
    return this.getLedger();
  }

  public vote(inFavor: boolean): Ledger {
    const r = this.contract.impureCircuits.vote(this.circuitContext, inFavor);
    logger.info({ section: "vote", gasCost: r.gasCost });
    return this.updateStateAndGetLedger(r);
  }

  public hasVoted(nf: Uint8Array): boolean {
    const r = this.contract.impureCircuits.hasVoted(this.circuitContext, nf);
    this.circuitContext = r.context;
    return r.result;
  }

  public yesCount(): bigint {
    const r = this.contract.impureCircuits.yesCount(this.circuitContext);
    this.circuitContext = r.context;
    return r.result;
  }

  public noCount(): bigint {
    const r = this.contract.impureCircuits.noCount(this.circuitContext);
    this.circuitContext = r.context;
    return r.result;
  }
}
