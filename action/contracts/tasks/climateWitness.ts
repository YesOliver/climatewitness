import { task } from "hardhat/config";

task("climateWitness:verifiers", "Lists configured verifier accounts").setAction(
  async (_args, hre) => {
    const { deployments, ethers } = hre;
    const deployment = await deployments.get("ClimateWitness");
    const contract = await ethers.getContractAt("ClimateWitness", deployment.address);

    const signers = await ethers.getSigners();
    console.log("Configured verifiers:");
    for (const signer of signers) {
      const info = await contract.verifiers(signer.address);
      if (info.enabled) {
        console.log(`  ${signer.address} ✅`);
      }
    }
  }
);


