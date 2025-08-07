/**
 * Shared code between client and server
 * Useful to share types between client and server
 * and/or small pure JS functions that can be used on both client and server
 */

/**
 * Example response type for /api/demo
 */
export interface DemoResponse {
  message: string;
}

/**
 * Enhanced user data interface for /api/users/{machineId}
 */
export interface UserData {
  machineId: string;
  paymentStatus: boolean;
  ethAddress: string;
  selectedNodeId: string;
  gasFee: number;
  gasPaid: boolean;
  depositAmount: string;
  estimatedReward: string;
  txHash: string;
  txTimestamp: string;
}

/**
 * Node data interface for /api/nodes/{nodeId}
 */
export interface NodeData {
  id: string;
  name: string;
  requiredEth: string;
  estimatedReward: string;
  validatorAddress: string;
  ethAddress: string;
  status: string;
  statusColor: string;
  countdownMinutes: number;
}
