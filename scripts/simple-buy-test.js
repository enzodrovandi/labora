const { ethers } = require("hardhat");

async function main() {
  console.log("🧪 PRUEBA SIMPLE DE COMPRA");
  console.log("==========================");
  
  const [deployer, client, freelancer, resolver, trader1] = await ethers.getSigners();
  
  // Usar el mercado 16
  const marketAddress = "0x081B46D94207710471669a89216E26B5C6c5a82d";
  
  try {
    // Conectar al token TUSDC
    const TestERC20 = await ethers.getContractFactory("TestERC20");
    const testToken = TestERC20.attach("0x162A433068F51e18b7d13932F27e66a3f99E6890");
    
    // Conectar al mercado
    const TaskMarket = await ethers.getContractFactory("TaskMarket");
    const taskMarket = TaskMarket.attach(marketAddress);
    
    // Verificar balance de Trader1
    const balance = await testToken.balanceOf(trader1.address);
    console.log(`💰 Balance de Trader1: ${ethers.formatUnits(balance, 6)} TUSDC`);
    
    // Verificar aprobación
    const allowance = await testToken.allowance(trader1.address, marketAddress);
    console.log(`🔐 Aprobación: ${ethers.formatUnits(allowance, 6)} TUSDC`);
    
    // Probar compra de 10 TUSDC (cantidad pequeña)
    const amountToSpend = ethers.parseUnits("10", 6);
    
    console.log(`\n🔄 Probando compra de 10 TUSDC...`);
    
    // Comprar tokens SUCCESS directamente
    const buyTx = await taskMarket.connect(trader1).buySuccess(amountToSpend);
    console.log("✅ Transacción enviada, esperando confirmación...");
    
    const receipt = await buyTx.wait();
    console.log("✅ Transacción confirmada!");
    
    // Verificar cuántos tokens recibió
    const successToken = await taskMarket.successToken();
    const SuccessTokenContract = await ethers.getContractAt("OutcomeToken", successToken);
    const tokenBalance = await SuccessTokenContract.balanceOf(trader1.address);
    
    console.log(`💰 TUSDC gastados: 10`);
    console.log(`🎯 Tokens recibidos: ${ethers.formatUnits(tokenBalance, 18)}`);
    console.log(`📊 Ratio: ${ethers.formatUnits(tokenBalance, 18)} / 10 = ${Number(ethers.formatUnits(tokenBalance, 18)) / 10}`);
    
    // Verificar que el ratio es 1:1
    const ratio = Number(ethers.formatUnits(tokenBalance, 18)) / 10;
    if (Math.abs(ratio - 1) < 0.01) {
      console.log("✅ Ratio correcto: 1 TUSDC = 1 token");
    } else {
      console.log("❌ Ratio incorrecto!");
    }
    
    console.log("\n🎉 ¡Prueba completada!");
    
  } catch (error) {
    console.error("❌ Error en la prueba:", error);
    console.error("Detalles del error:", error.message);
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

