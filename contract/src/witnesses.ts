// Private state + witness for the anonymous-vote contract.
//
// The only hidden input is the voter's secret key. The on-chain nullifier is
// persistentHash([secretKey]); the key itself is never disclosed.
export type VotePrivateState = {
  secretKey: Uint8Array;
};

export const createVotePrivateState = (secretKey: Uint8Array): VotePrivateState => {
  return { secretKey };
};

type WitnessContext<T> = {
  privateState: T;
};

export const witnesses = {
  localSecretKey: (
    context: WitnessContext<VotePrivateState>,
  ): [VotePrivateState, Uint8Array] => {
    return [context.privateState, context.privateState.secretKey];
  },
};
