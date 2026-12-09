/* eslint-disable @typescript-eslint/no-require-imports -- Hardhat 2 loads this test as CommonJS. */
const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture, time } = require("@nomicfoundation/hardhat-network-helpers");

describe("PagerEscrowV2", function () {
  const reward = 1_000_001n;
  const proof = (i) => ethers.toBeHex(i, 12);

  async function setup() {
    const [creator, platform, ...hunters] = await ethers.getSigners();
    const token = await ethers.deployContract("MockERC20");
    const escrow = await ethers.deployContract("PagerEscrowV2", [token.target, platform.address]);
    await token.mint(creator.address, reward * 5n);
    await token.approve(escrow.target, reward * 5n);
    const deadline = (await time.latest()) + 86400;
    return { creator, platform, hunters, token, escrow, deadline };
  }

  it("locks the total deposit and pays each of five distinct proofs and hunters once", async function () {
    const { creator, platform, hunters, token, escrow, deadline } = await loadFixture(setup);
    await expect(escrow.createBounty(reward, deadline, 5)).to.emit(escrow, "BountyCreated")
      .withArgs(1, creator.address, reward, deadline, 5);
    expect(await token.balanceOf(escrow.target)).to.equal(reward * 5n);
    for (let i = 0; i < 5; i++) {
      await expect(escrow.approveBounty(1, hunters[i].address, proof(i + 1))).to.emit(escrow, "BountyApproved")
        .withArgs(1, hunters[i].address, proof(i + 1), reward);
      expect(await token.balanceOf(hunters[i].address)).to.equal(980_001n);
      const bounty = await escrow.bounties(1);
      expect(bounty.paidCount).to.equal(i + 1);
      expect(bounty.active).to.equal(i < 4);
    }
    expect(await token.balanceOf(platform.address)).to.equal(100_000n);
    expect(await token.balanceOf(escrow.target)).to.equal(0);
    await expect(escrow.approveBounty(1, hunters[5].address, proof(6))).to.be.revertedWith("Inactive");
  });

  it("keeps unfilled rewards available to their creator for refund after expiry", async function () {
    const { creator, hunters, token, escrow, deadline } = await loadFixture(setup);
    await escrow.createBounty(reward, deadline, 3);
    await escrow.approveBounty(1, hunters[0].address, proof(1));
    await expect(escrow.refundExpired(1)).to.be.revertedWith("Not expired");
    await time.increaseTo(deadline + 1);
    await expect(escrow.connect(hunters[1]).refundExpired(1)).to.be.revertedWith("Not creator");
    await expect(escrow.refundExpired(1)).to.emit(escrow, "BountyRefunded")
      .withArgs(1, creator.address, 2n * reward);
    expect(await token.balanceOf(creator.address)).to.equal(4n * reward);
    expect(await token.balanceOf(hunters[0].address)).to.equal(980_001n);
    await expect(escrow.refundExpired(1)).to.be.revertedWith("Inactive");
  });

  it("restricts creator actions, checks proof identity, and enforces one reward per hunter", async function () {
    const { creator, hunters, escrow, deadline } = await loadFixture(setup);
    const [alice, bob] = hunters;
    await escrow.createBounty(reward, deadline, 3);
    await expect(escrow.connect(alice).approveBounty(1, bob, proof(1))).to.be.revertedWith("Not creator");
    await expect(escrow.approveBounty(1, creator, proof(1))).to.be.revertedWith("Invalid hunter");
    await expect(escrow.approveBounty(1, ethers.ZeroAddress, proof(1))).to.be.revertedWith("Invalid hunter");
    await expect(escrow.approveBounty(1, alice, proof(0))).to.be.revertedWith("Invalid proof");
    await expect(escrow.reject(1, alice, proof(1))).to.emit(escrow, "SubmissionRejected");
    await expect(escrow.approveBounty(1, alice, proof(1))).to.be.revertedWith("Invalid proof");
    await escrow.approveBounty(1, alice, proof(2));
    await expect(escrow.approveBounty(1, alice, proof(3))).to.be.revertedWith("Already paid");
    await expect(escrow.approveBounty(1, bob, proof(2))).to.be.revertedWith("Invalid proof");
  });

  it("validates configuration, winner limits, deadlines and deposit funding", async function () {
    const { creator, token, escrow, deadline } = await loadFixture(setup);
    await expect(ethers.deployContract("PagerEscrowV2", [creator.address, creator.address])).to.be.revertedWith("Invalid configuration");
    await expect(ethers.deployContract("PagerEscrowV2", [token.target, ethers.ZeroAddress])).to.be.revertedWith("Invalid configuration");
    for (const limit of [0, 6]) {
      await expect(escrow.createBounty(reward, deadline, limit)).to.be.revertedWith("Invalid reward or winner count");
    }
    await expect(escrow.createBounty(0, deadline, 2)).to.be.revertedWith("Invalid reward or winner count");
    await expect(escrow.createBounty(reward, 1, 2)).to.be.revertedWith("Invalid deadline");
    await expect(escrow.createBounty(reward, deadline + 604800, 2)).to.be.revertedWith("Invalid deadline");
    await token.approve(escrow.target, reward);
    await expect(escrow.createBounty(reward, deadline, 2)).to.be.revertedWith("Insufficient allowance");
    expect(await escrow.bountyCount()).to.equal(0);
  });
});
