import { expect } from "chai";
import { ethers, fhevm } from "hardhat";
import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";
import { FhevmType } from "@fhevm/hardhat-plugin";

describe("ClimateWitness", () => {
  let deployer: HardhatEthersSigner;
  let alice: HardhatEthersSigner;
  let bob: HardhatEthersSigner;
  let carol: HardhatEthersSigner;

  before(async () => {
    const signers = await ethers.getSigners();
    [deployer, alice, bob, carol] = signers;
  });

  it("submits encrypted witness and reaches verified threshold", async function () {
    if (!fhevm.isMock) {
      this.skip();
    }

    const factory = await ethers.getContractFactory("ClimateWitness");
    const contract = await factory.deploy(deployer.address, 2);
    await contract.waitForDeployment();
    const contractAddress = await contract.getAddress();

    await contract.connect(deployer).setVerifier(bob.address, true);
    await contract.connect(deployer).setVerifier(carol.address, true);

    const severityInput = await fhevm
      .createEncryptedInput(contractAddress, alice.address)
      .add32(7200)
      .encrypt();
    const rainfallInput = await fhevm
      .createEncryptedInput(contractAddress, alice.address)
      .add64(13500n)
      .encrypt();
    const mediaInput = await fhevm
      .createEncryptedInput(contractAddress, alice.address)
      .addBool(true)
      .encrypt();

    const locationHash = ethers.solidityPackedKeccak256(["string"], ["shanghai-pudong:blur=5km"]);
    const sensorHash = ethers.solidityPackedKeccak256(["string"], ['{"device":"WX-01","gust":32.5}']);

    const tx = await contract
      .connect(alice)
      .submitWitness(
        1,
        locationHash,
        "ipfs://evidence",
        sensorHash,
        severityInput.handles[0],
        severityInput.inputProof,
        rainfallInput.handles[0],
        rainfallInput.inputProof,
        mediaInput.handles[0],
        mediaInput.inputProof
      );
    await tx.wait();

    const witness = await contract.getWitness(1);
    expect(witness.submitter).to.equal(alice.address);
    expect(witness.status).to.equal(0);
    expect(witness.verifyCount).to.equal(0);

    const decryptedSeverity = await fhevm.userDecryptEuint(
      FhevmType.euint32,
      witness.encryptedSeverity,
      contractAddress,
      alice
    );
    const decryptedRainfall = await fhevm.userDecryptEuint(
      FhevmType.euint64,
      witness.encryptedRainfall,
      contractAddress,
      alice
    );
    const decryptedHasMedia = await fhevm.userDecryptEbool(
      witness.encryptedHasMediaKey,
      contractAddress,
      alice
    );

    expect(decryptedSeverity).to.equal(7200);
    expect(decryptedRainfall).to.equal(13500n);
    expect(decryptedHasMedia).to.equal(true);

    await expect(contract.connect(bob).verifyWitness(1, true, "ipfs://verify-1")).to.emit(
      contract,
      "WitnessVerified"
    );
    await expect(contract.connect(carol).verifyWitness(1, true, "ipfs://verify-2")).to.emit(
      contract,
      "WitnessVerified"
    );

    const witnessAfter = await contract.getWitness(1);
    expect(witnessAfter.verifyCount).to.equal(2);
    expect(witnessAfter.status).to.equal(1);
  });
});


