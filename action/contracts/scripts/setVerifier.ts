import hre from "hardhat";

const { ethers, getNamedAccounts, deployments } = hre;

const TARGET_VERIFIER = (() => {
  const v = process.env.TARGET_VERIFIER ?? "";
  try {
    return v ? ethers.getAddress(v) : ethers.getAddress("0x8626f6940e2eb28930efb4cef49b2d1f2c9c1199");
  } catch {
    return ethers.getAddress("0x8626f6940e2eb28930efb4cef49b2d1f2c9c1199");
  }
})();

async function main() {
  const { governance, deployer } = await getNamedAccounts();
  const signerAddress = governance ?? deployer;
  if (!signerAddress) {
    throw new Error("No signer available to set verifier");
  }

  const signer = await ethers.getSigner(signerAddress);
  const deployment = await deployments.get("ClimateWitness");
  const climateWitness = await ethers.getContractAt("ClimateWitness", deployment.address, signer);
  const tx = await climateWitness.setVerifier(TARGET_VERIFIER as `0x${string}`, true);
  await tx.wait();

  console.log(`Verifier ${TARGET_VERIFIER} enabled by ${await signer.getAddress()}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

