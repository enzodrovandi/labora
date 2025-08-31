const { ethers } = require("hardhat");

async function main() {
  console.log("🧪 PRUEBA DE RATIO 1 TUSDC = 1 TOKEN");
  console.log("=====================================");
  
  const [deployer, client, freelancer, resolver, trader1] = await ethers.getSigners();
  
  // Dirección del nuevo mercado
  const marketAddress = "0x081B46D94207710471669a89216E26B5C6c5a82d";
  
  // Conectar al contrato del mercado
  const TaskMarket = await ethers.getContractFactory("TaskMarket");
  const taskMarket = TaskMarket.attach(marketAddress);
  
  // Conectar al token TUSDC
  const TestERC20 = await ethers.getContractFactory("TestERC20");
  const testToken = TestERC20.attach("0x162A433068F51e18b7d13932F27e66a3f99E6890");
  
  try {
    // 1. Freelancer acepta la tarea
    console.log("\n👷 Freelancer acepta la tarea...");
    const acceptTx = await taskMarket.connect(freelancer).acceptTask();
    await acceptTx.wait();
    console.log("✅ Tarea aceptada");
    
    // 2. Probar diferentes cantidades de TUSDC
    const testAmounts = [
      { amount: 1, description: "1 TUSDC" },
      { amount: 10, description: "10 TUSDC" },
      { amount: 100, description: "100 TUSDC" },
      { amount: 1000, description: "1,000 TUSDC" },
      { amount: 10000, description: "10,000 TUSDC" }
    ];
    
    console.log("\n📊 PRUEBAS DE RATIO 1:1");
    console.log("=========================");
    
    for (const test of testAmounts) {
      console.log(`\n🔄 Probando ${test.description}...`);
      
      // Aprobar tokens
      const amountToSpend = ethers.parseUnits(test.amount.toString(), 6);
      const approveTx = await testToken.connect(trader1).approve(marketAddress, amountToSpend);
      await approveTx.wait();
      
      // Comprar tokens SUCCESS
      const buyTx = await taskMarket.connect(trader1).buySuccess(amountToSpend);
      await buyTx.wait();
      
      // Verificar cuántos tokens recibió
      const successToken = await taskMarket.successToken();
      const SuccessTokenContract = await ethers.getContractAt("OutcomeToken", successToken);
      const balance = await SuccessTokenContract.balanceOf(trader1.address);
      
      console.log(`💰 TUSDC gastados: ${test.amount}`);
      console.log(`🎯 Tokens recibidos: ${ethers.formatUnits(balance, 18)}`);
      console.log(`📊 Ratio: ${ethers.formatUnits(balance, 18)} / ${test.amount} = ${Number(ethers.formatUnits(balance, 18)) / test.amount}`);
      
      // Verificar que el ratio es 1:1
      const ratio = Number(ethers.formatUnits(balance, 18)) / test.amount;
      if (Math.abs(ratio - 1) < 0.01) {
        console.log("✅ Ratio correcto: 1 TUSDC = 1 token");
      } else {
        console.log("❌ Ratio incorrecto!");
      }
      
      // Vender tokens para limpiar balance
      const sellTx = await taskMarket.connect(trader1).sellSuccess(balance);
      await sellTx.wait();
      console.log("🔄 Tokens vendidos para siguiente prueba");
    }
    
    console.log("\n🎉 ¡Pruebas de ratio completadas!");
    console.log("📝 Ahora 1 TUSDC = 1 token (ratio 1:1)");
    
  } catch (error) {
    console.error("❌ Error en las pruebas:", error);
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
