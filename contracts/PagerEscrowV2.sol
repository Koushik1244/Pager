// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {IERC20} from "./PagerEscrow.sol";

/// @notice Escrows a fixed USDC reward for each of up to five distinct hunters.
contract PagerEscrowV2 {
    IERC20 public immutable usdc;
    address public immutable platform;
    uint256 public bountyCount;
    bool private entered;

    struct Bounty {
        address creator;
        uint256 reward;
        bool active;
        uint256 deadline;
        uint8 maxWinners;
        uint8 paidCount;
    }

    mapping(uint256 => Bounty) public bounties;
    mapping(uint256 => mapping(address => bool)) public paidHunter;
    mapping(uint256 => mapping(bytes12 => bool)) public reviewedProof;

    event BountyCreated(uint256 indexed bountyId, address indexed creator, uint256 reward, uint256 deadline, uint8 maxWinners);
    event BountyApproved(uint256 indexed bountyId, address indexed hunter, bytes12 indexed proofId, uint256 amount);
    event SubmissionRejected(uint256 indexed bountyId, address indexed hunter, bytes12 indexed proofId);
    event BountyRefunded(uint256 indexed bountyId, address indexed creator, uint256 amount);

    constructor(address token, address feeRecipient) {
        require(token.code.length != 0 && feeRecipient != address(0), "Invalid configuration");
        usdc = IERC20(token);
        platform = feeRecipient;
    }

    modifier nonReentrant() {
        require(!entered, "Reentrant call");
        entered = true;
        _;
        entered = false;
    }

    function createBounty(uint256 reward, uint256 deadline, uint8 maxWinners) external nonReentrant {
        require(reward > 0 && maxWinners >= 1 && maxWinners <= 5, "Invalid reward or winner count");
        require(deadline >= block.timestamp + 1 hours && deadline <= block.timestamp + 7 days, "Invalid deadline");
        uint256 id = ++bountyCount;
        bounties[id] = Bounty(msg.sender, reward, true, deadline, maxWinners, 0);
        require(usdc.transferFrom(msg.sender, address(this), reward * maxWinners), "Deposit failed");
        emit BountyCreated(id, msg.sender, reward, deadline, maxWinners);
    }

    modifier creatorOfActive(uint256 id) {
        require(bounties[id].creator == msg.sender, "Not creator");
        require(bounties[id].active, "Inactive");
        _;
    }

    function approveBounty(uint256 id, address hunter, bytes12 proofId) external nonReentrant creatorOfActive(id) {
        require(hunter != address(0) && hunter != msg.sender, "Invalid hunter");
        require(!paidHunter[id][hunter], "Already paid");
        require(proofId != bytes12(0) && !reviewedProof[id][proofId], "Invalid proof");
        Bounty storage bounty = bounties[id];
        paidHunter[id][hunter] = true;
        reviewedProof[id][proofId] = true;
        bounty.paidCount++;
        bounty.active = bounty.paidCount < bounty.maxWinners;
        uint256 fee = bounty.reward / 50;
        require(usdc.transfer(hunter, bounty.reward - fee), "Hunter transfer failed");
        if (fee > 0) require(usdc.transfer(platform, fee), "Fee transfer failed");
        emit BountyApproved(id, hunter, proofId, bounty.reward);
    }

    function reject(uint256 id, address hunter, bytes12 proofId) external creatorOfActive(id) {
        require(hunter != address(0) && hunter != msg.sender, "Invalid hunter");
        require(proofId != bytes12(0) && !reviewedProof[id][proofId], "Invalid proof");
        reviewedProof[id][proofId] = true;
        emit SubmissionRejected(id, hunter, proofId);
    }

    function refundExpired(uint256 id) external nonReentrant creatorOfActive(id) {
        Bounty storage bounty = bounties[id];
        require(block.timestamp > bounty.deadline, "Not expired");
        bounty.active = false;
        uint256 remaining = bounty.reward * (bounty.maxWinners - bounty.paidCount);
        require(usdc.transfer(msg.sender, remaining), "Refund failed");
        emit BountyRefunded(id, msg.sender, remaining);
    }
}
