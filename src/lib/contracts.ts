import { getAddress, isAddress, ZeroAddress } from "ethers";

export const ESCROW_ADDRESS = "0xa8c9D1d2CB862f3C91E3C4cBbA7B8DE0fd5Bf8E9";

export const USDC_ADDRESS = "0x534b2f3A21130d7a60830c2Df862319e593943A3";

export const ESCROW_ABI = [
    "function createBounty(uint256 amount, uint256 deadline) external",
    "function bountyCount() view returns (uint256)",
    "function approveBounty(uint256 bountyId, address hunter) external",
    "function refundExpired(uint256 bountyId) external",
    "function reject(uint256 bountyId, address hunter) external",
    "function bounties(uint256) view returns (address creator, uint256 amount, bool active, uint256 deadline)",
    "event BountyCreated(uint256 indexed bountyId, address indexed creator, uint256 amount, uint256 deadline)",
    "event BountyApproved(uint256 indexed bountyId, address indexed hunter, uint256 amount)",
    "event SubmissionRejected(uint256 indexed bountyId, address indexed hunter)",
    "event BountyRefunded(uint256 indexed bountyId, address indexed creator, uint256 amount)"
];

const V2_ABI = [
    "function createBounty(uint256 reward, uint256 deadline, uint8 maxWinners)",
    "function approveBounty(uint256 bountyId, address hunter, bytes12 proofId)",
    "function reject(uint256 bountyId, address hunter, bytes12 proofId)",
    "function refundExpired(uint256 bountyId)",
    "function usdc() view returns (address)",
    "function bounties(uint256) view returns (address creator, uint256 reward, bool active, uint256 deadline, uint8 maxWinners, uint8 paidCount)",
    "function paidHunter(uint256 bountyId, address hunter) view returns (bool)",
    "event BountyCreated(uint256 indexed bountyId, address indexed creator, uint256 reward, uint256 deadline, uint8 maxWinners)",
    "event BountyApproved(uint256 indexed bountyId, address indexed hunter, bytes12 indexed proofId, uint256 amount)",
    "event SubmissionRejected(uint256 indexed bountyId, address indexed hunter, bytes12 indexed proofId)",
    "event BountyRefunded(uint256 indexed bountyId, address indexed creator, uint256 amount)"
];

const configuredV2 = process.env.NEXT_PUBLIC_ESCROW_V2_ADDRESS;
export const ESCROW_V2_ADDRESS = configuredV2 && isAddress(configuredV2)
    && getAddress(configuredV2) !== ZeroAddress && getAddress(configuredV2) !== getAddress(ESCROW_ADDRESS)
    ? getAddress(configuredV2) : null;

export type BountyDeployment = { escrowVersion?: number; escrowAddress?: string | null };

/** Existing records always resolve to the deployment that locked their funds. */
export function getBountyEscrow(bounty: BountyDeployment) {
    if (bounty.escrowVersion === 2) {
        if (!bounty.escrowAddress || !isAddress(bounty.escrowAddress)) throw new Error("Missing v2 escrow address");
        return { address: getAddress(bounty.escrowAddress), abi: V2_ABI };
    }
    return { address: ESCROW_ADDRESS, abi: ESCROW_ABI };
}

export const ERC20_ABI = [
    "function approve(address spender, uint256 amount) external returns (bool)",
    "function decimals() view returns (uint8)"
];
