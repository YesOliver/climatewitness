import { DeployFunction } from "hardhat-deploy/types";
import { HardhatRuntimeEnvironment } from "hardhat/types";

const func: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { deployer, governance } = await hre.getNamedAccounts();
  const { deploy, log } = hre.deployments;

  const initialThreshold = 2;

  const deployment = await deploy("ClimateWitness", {
    from: deployer,
    args: [governance || deployer, initialThreshold],
    log: true,
  });

  log(`ClimateWitness deployed at ${deployment.address}`);
};

export default func;
func.tags = ["ClimateWitness"];
func.id = "deploy_climate_witness";


