const { ethers } = require("hardhat");

async function main() {
  console.log("👨‍💻 Aceptando tarea en Mercado 1...");

  // Obtener cuentas
  const [deployer, client, freelancer, resolver, trader1, trader2] = await ethers.getSigners();
  
  console.log("📝 Usando cuenta freelancer:", freelancer.address);

  // Direcciones de contratos desplegados
  const MARKET_FACTORY_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";

  // Obtener contrato
  const marketFactory = await ethers.getContractAt("MarketFactory", MARKET_FACTORY_ADDRESS);

  console.log("✅ Contrato obtenido");

  // Obtener información del Mercado 1
  const marketInfo = await marketFactory.getMarketInfo(1);
  console.log("🏪 Mercado 1:", {
    description: marketInfo.description,
    address: marketInfo.marketAddress,
    rewardAmount: ethers.formatUnits(marketInfo.rewardAmount, 6)
  });

  const taskMarket = await ethers.getContractAt("TaskMarket", marketInfo.marketAddress);
  
  // Verificar estado actual
  const currentState = await taskMarket.currentState();
  console.log(`🔄 Estado actual: ${currentState}`);
  
  // Verificar freelancer actual
  const currentFreelancer = await taskMarket.freelancer();
  console.log(`👨‍💻 Freelancer actual: ${currentFreelancer}`);

  console.log("✅ Condiciones correctas para aceptar tarea");
  
  // Aceptar la tarea
  console.log("👨‍💻 Aceptando tarea...");
  const tx = await taskMarket.acceptTask();
  await tx.wait();
  
  console.log("✅ Tarea aceptada exitosamente!");
  
  // Verificar estado final
  const finalState = await taskMarket.currentState();
  const finalFreelancer = await taskMarket.freelancer();
  
  console.log(`🔄 Estado final: ${finalState}`);
  console.log(`👨‍💻 Freelancer final: ${finalFreelancer}`);
  
  if (finalState === 1 && finalFreelancer === freelancer.address) {
    console.log("🎉 ¡Mercado 1 listo para trading!");
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Error:", error);
    process.exit(1);
  });
