const { ethers } = require("hardhat");

async function main() {
  console.log("💰 Verificando financiamiento del mercado");
  console.log("========================================");
  
  const [deployer, client, freelancer, resolver, trader1] = await ethers.getSigners();
  
  // Usar el mercado 16
  const marketAddress = "0x081B46D94207710471669a89216E26B5C6c5a82d";
  
  try {
    // Conectar al mercado
    const TaskMarket = await ethers.getContractFactory("TaskMarket");
    const taskMarket = TaskMarket.attach(marketAddress);
    
    // Verificar estado
    const state = await taskMarket.currentState();
    console.log(`📊 Estado: ${state}`);
    
    // Verificar recompensa
    const rewardAmount = await taskMarket.rewardAmount();
    console.log(`💰 Recompensa: ${ethers.formatUnits(rewardAmount, 6)} TUSDC`);
    
    // Verificar si está financiado
    const successPool = await taskMarket.successPool();
    const failurePool = await taskMarket.failurePool();
    console.log(`📦 SUCCESS Pool: ${ethers.formatUnits(successPool, 6)} TUSDC`);
    console.log(`📦 FAILURE Pool: ${ethers.formatUnits(failurePool, 6)} TUSDC`);
    
    const totalPool = successPool + failurePool;
    console.log(`📦 Total Pool: ${ethers.formatUnits(totalPool, 6)} TUSDC`);
    
    if (totalPool >= rewardAmount) {
      console.log("✅ Mercado está financiado");
    } else {
      console.log("❌ Mercado NO está financiado");
      console.log("🔄 Financiando mercado...");
      
      // Conectar al token
      const TestERC20 = await ethers.getContractFactory("TestERC20");
      const testToken = TestERC20.attach("0x162A433068F51e18b7d13932F27e66a3f99E6890");
      
      // Aprobar tokens
      const approveTx = await testToken.connect(client).approve(marketAddress, rewardAmount);
      await approveTx.wait();
      console.log("✅ Tokens aprobados");
      
      // Financiar mercado
      const fundTx = await taskMarket.connect(client).fundMarket();
      await fundTx.wait();
      console.log("✅ Mercado financiado");
      
      // Verificar pools después del financiamiento
      const newSuccessPool = await taskMarket.successPool();
      const newFailurePool = await taskMarket.failurePool();
      const newTotalPool = newSuccessPool + newFailurePool;
      console.log(`📦 Nuevo Total Pool: ${ethers.formatUnits(newTotalPool, 6)} TUSDC`);
    }
    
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

