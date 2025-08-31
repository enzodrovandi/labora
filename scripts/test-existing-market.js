const { ethers } = require("hardhat");

async function main() {
  console.log("🧪 PRUEBA DE RATIO EN MERCADO EXISTENTE");
  console.log("========================================");
  
  const [deployer, client, freelancer, resolver, trader1] = await ethers.getSigners();
  
  // Conectar al token TUSDC
  const TestERC20 = await ethers.getContractFactory("TestERC20");
  const testToken = TestERC20.attach("0x162A433068F51e18b7d13932F27e66a3f99E6890");
  
  // Usar el mercado 16 que ya existe
  const marketAddress = "0x081B46D94207710471669a89216E26B5C6c5a82d";
  
  try {
    // Verificar balance de Trader1
    const balance = await testToken.balanceOf(trader1.address);
    console.log(`💰 Balance de Trader1: ${ethers.formatUnits(balance, 6)} TUSDC`);
    
    // Conectar al mercado
    const TaskMarket = await ethers.getContractFactory("TaskMarket");
    const taskMarket = TaskMarket.attach(marketAddress);
    
    // Verificar estado del mercado
    const state = await taskMarket.currentState();
    console.log(`📊 Estado del mercado: ${state} (tipo: ${typeof state})`);
    
    if (Number(state) === 1) {
      console.log("✅ Mercado en estado WorkInProgress - listo para trading");
    } else {
      console.log("❌ El mercado no está en estado WorkInProgress (estado actual: " + state + ")");
      return;
    }
    
    // Probar compra de 100 TUSDC
    const amountToSpend = ethers.parseUnits("100", 6);
    
    console.log(`\n🔄 Probando compra de 100 TUSDC...`);
    
    // Aprobar tokens
    const approveTraderTx = await testToken.connect(trader1).approve(marketAddress, amountToSpend);
    await approveTraderTx.wait();
    console.log("✅ Tokens aprobados");
    
    // Comprar tokens SUCCESS
    const buyTx = await taskMarket.connect(trader1).buySuccess(amountToSpend);
    await buyTx.wait();
    console.log("✅ Compra completada");
    
    // Verificar cuántos tokens recibió
    const successToken = await taskMarket.successToken();
    const SuccessTokenContract = await ethers.getContractAt("OutcomeToken", successToken);
    const tokenBalance = await SuccessTokenContract.balanceOf(trader1.address);
    
    console.log(`💰 TUSDC gastados: 100`);
    console.log(`🎯 Tokens recibidos: ${ethers.formatUnits(tokenBalance, 18)}`);
    console.log(`📊 Ratio: ${ethers.formatUnits(tokenBalance, 18)} / 100 = ${Number(ethers.formatUnits(tokenBalance, 18)) / 100}`);
    
    // Verificar que el ratio es 1:1
    const ratio = Number(ethers.formatUnits(tokenBalance, 18)) / 100;
    if (Math.abs(ratio - 1) < 0.01) {
      console.log("✅ Ratio correcto: 1 TUSDC = 1 token");
    } else {
      console.log("❌ Ratio incorrecto!");
    }
    
    // Probar con 1000 TUSDC
    console.log(`\n🔄 Probando compra de 1000 TUSDC...`);
    const amountToSpend2 = ethers.parseUnits("1000", 6);
    
    const approveTraderTx2 = await testToken.connect(trader1).approve(marketAddress, amountToSpend2);
    await approveTraderTx2.wait();
    
    const buyTx2 = await taskMarket.connect(trader1).buySuccess(amountToSpend2);
    await buyTx2.wait();
    
    const tokenBalance2 = await SuccessTokenContract.balanceOf(trader1.address);
    
    console.log(`💰 TUSDC gastados: 1100 (100 + 1000)`);
    console.log(`🎯 Tokens recibidos: ${ethers.formatUnits(tokenBalance2, 18)}`);
    console.log(`📊 Ratio: ${ethers.formatUnits(tokenBalance2, 18)} / 1100 = ${Number(ethers.formatUnits(tokenBalance2, 18)) / 1100}`);
    
    const ratio2 = Number(ethers.formatUnits(tokenBalance2, 18)) / 1100;
    if (Math.abs(ratio2 - 1) < 0.01) {
      console.log("✅ Ratio correcto: 1 TUSDC = 1 token");
    } else {
      console.log("❌ Ratio incorrecto!");
    }
    
    console.log("\n🎉 ¡Prueba completada!");
    
  } catch (error) {
    console.error("❌ Error en la prueba:", error);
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
