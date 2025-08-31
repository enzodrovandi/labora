const { ethers } = require("hardhat");

async function main() {
  console.log("👷 Aceptando tarea en mercado");
  console.log("==============================");
  
  const [deployer, client, freelancer, resolver, trader1] = await ethers.getSigners();
  
  // Usar el mercado 16
  const marketAddress = "0x081B46D94207710471669a89216E26B5C6c5a82d";
  
  try {
    // Conectar al mercado
    const TaskMarket = await ethers.getContractFactory("TaskMarket");
    const taskMarket = TaskMarket.attach(marketAddress);
    
    // Verificar estado actual
    const state = await taskMarket.currentState();
    console.log(`📊 Estado actual: ${state}`);
    
    // Verificar si ya hay freelancer
    const currentFreelancer = await taskMarket.freelancer();
    console.log(`👷 Freelancer actual: ${currentFreelancer}`);
    
    if (currentFreelancer === ethers.ZeroAddress) {
      console.log("🔄 Aceptando tarea...");
      const acceptTx = await taskMarket.connect(freelancer).acceptTask();
      await acceptTx.wait();
      console.log("✅ Tarea aceptada por freelancer");
    } else {
      console.log("✅ Ya hay un freelancer asignado");
    }
    
    // Verificar estado final
    const finalState = await taskMarket.currentState();
    console.log(`📊 Estado final: ${finalState}`);
    
    const finalFreelancer = await taskMarket.freelancer();
    console.log(`👷 Freelancer final: ${finalFreelancer}`);
    
  } catch (error) {
    console.error("❌ Error:", error);
  }
}

if (require.main === module) {
  main()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}

module.exports = main;

