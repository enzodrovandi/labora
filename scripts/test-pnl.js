const { ethers } = require("hardhat");

// Direcciones de los contratos desplegados
const ADDRESSES = {
  MarketFactory: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
  TestToken: "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0"
};

async function main() {
  console.log("🧪 Prueba de P&L y Cálculos del Backend");
  console.log("=====================================");
  
  const [deployer, client, freelancer, resolver, trader1] = await ethers.getSigners();
  
  console.log("👤 Trader de prueba:", trader1.address);

  // Conectar a los contratos
  const MarketFactory = await ethers.getContractFactory("MarketFactory");
  const TaskMarket = await ethers.getContractFactory("TaskMarket");
  const TestERC20 = await ethers.getContractFactory("TestERC20");
  
  const marketFactory = MarketFactory.attach(ADDRESSES.MarketFactory);
  const testToken = TestERC20.attach(ADDRESSES.TestToken);

  try {
    // 1. Crear un mercado de prueba
    console.log("\n📦 Creando mercado de prueba...");
    const rewardAmount = ethers.parseUnits("1000", 6);
    
    const tx = await marketFactory.connect(client).createMarket(
      "Prueba de P&L - Desarrollo de API",
      "API REST con autenticación",
      "Código fuente + documentación",
      resolver.address,
      ADDRESSES.TestToken,
      rewardAmount
    );
    
    const receipt = await tx.wait();
    const marketCreatedEvent = receipt.logs.find(
      log => log.fragment && log.fragment.name === "MarketCreated"
    );
    
    const marketAddress = marketCreatedEvent.args[1];
    console.log("✅ Mercado creado:", marketAddress);

    // 2. Financiar el mercado
    console.log("\n💸 Financiando mercado...");
    const taskMarket = TaskMarket.attach(marketAddress);
    
    let fundTx = await testToken.connect(client).approve(marketAddress, rewardAmount);
    await fundTx.wait();
    
    fundTx = await taskMarket.connect(client).fundMarket();
    await fundTx.wait();
    console.log("✅ Mercado financiado");

    // 3. Freelancer acepta
    console.log("\n👷 Freelancer acepta tarea...");
    const acceptTx = await taskMarket.connect(freelancer).acceptTask();
    await acceptTx.wait();
    console.log("✅ Tarea aceptada");

    // 4. Dar tokens al trader
    console.log("\n💰 Dando tokens al trader...");
    const tokenAmount = ethers.parseUnits("5000", 6);
    const mintTx = await testToken.mint(trader1.address, tokenAmount);
    await mintTx.wait();
    console.log("✅ Tokens distribuidos");

    // 5. Pruebas de trading y P&L
    console.log("\n📈 PRUEBAS DE TRADING Y P&L");
    
    // Primera compra
    console.log("\n🛒 Compra 1: 500 TUSDC en SUCCESS");
    const amount1 = ethers.parseUnits("500", 6);
    
    let approveTx = await testToken.connect(trader1).approve(marketAddress, amount1);
    await approveTx.wait();
    
    const buyTx1 = await taskMarket.connect(trader1).buySuccess(amount1);
    await buyTx1.wait();
    
    // Verificar precios después de la compra
    let successPrice = await taskMarket.getSuccessPrice();
    let failurePrice = await taskMarket.getFailurePrice();
    console.log(`📊 Precios después de compra 1: SUCCESS ${successPrice}% | FAILURE ${failurePrice}%`);
    
    // Verificar balances
    const successToken = await taskMarket.successToken();
    const SuccessTokenContract = await ethers.getContractAt("OutcomeToken", successToken);
    let successBalance = await SuccessTokenContract.balanceOf(trader1.address);
    console.log(`💰 Balance SUCCESS: ${ethers.formatUnits(successBalance, 18)} tokens`);
    
    // Calcular valor de venta
    let sellPrice = await taskMarket.calculateTokenSellPrice(successBalance, true);
    console.log(`💵 Valor de venta actual: ${ethers.formatUnits(sellPrice, 6)} TUSDC`);
    console.log(`📈 P&L aproximado: ${Number(ethers.formatUnits(sellPrice, 6)) - 500} TUSDC`);

    // Segunda compra para probar cambios de precio
    console.log("\n🛒 Compra 2: 300 TUSDC en FAILURE");
    const amount2 = ethers.parseUnits("300", 6);
    
    approveTx = await testToken.connect(trader1).approve(marketAddress, amount2);
    await approveTx.wait();
    
    const buyTx2 = await taskMarket.connect(trader1).buyFailure(amount2);
    await buyTx2.wait();
    
    // Verificar precios después de la segunda compra
    successPrice = await taskMarket.getSuccessPrice();
    failurePrice = await taskMarket.getFailurePrice();
    console.log(`📊 Precios después de compra 2: SUCCESS ${successPrice}% | FAILURE ${failurePrice}%`);
    
    // Verificar balances de ambos tokens
    const failureToken = await taskMarket.failureToken();
    const FailureTokenContract = await ethers.getContractAt("OutcomeToken", failureToken);
    
    successBalance = await SuccessTokenContract.balanceOf(trader1.address);
    const failureBalance = await FailureTokenContract.balanceOf(trader1.address);
    
    console.log(`💰 Balance SUCCESS: ${ethers.formatUnits(successBalance, 18)} tokens`);
    console.log(`💰 Balance FAILURE: ${ethers.formatUnits(failureBalance, 18)} tokens`);
    
    // Calcular valores de venta actuales
    const successSellPrice = await taskMarket.calculateTokenSellPrice(successBalance, true);
    const failureSellPrice = await taskMarket.calculateTokenSellPrice(failureBalance, false);
    
    console.log(`💵 Valor venta SUCCESS: ${ethers.formatUnits(successSellPrice, 6)} TUSDC`);
    console.log(`💵 Valor venta FAILURE: ${ethers.formatUnits(failureSellPrice, 6)} TUSDC`);
    
    const totalCurrentValue = Number(ethers.formatUnits(successSellPrice, 6)) + Number(ethers.formatUnits(failureSellPrice, 6));
    const totalInvested = 500 + 300; // 800 TUSDC total
    const pnl = totalCurrentValue - totalInvested;
    
    console.log(`\n📊 RESUMEN P&L:`);
    console.log(`💸 Total invertido: ${totalInvested} TUSDC`);
    console.log(`💰 Valor actual: ${totalCurrentValue.toFixed(2)} TUSDC`);
    console.log(`📈 P&L: ${pnl >= 0 ? '+' : ''}${pnl.toFixed(2)} TUSDC (${((pnl / totalInvested) * 100).toFixed(1)}%)`);

    // Prueba de venta parcial
    console.log("\n🔄 Prueba de venta parcial...");
    const tokensToSell = ethers.parseUnits("50", 18); // Vender 50 tokens SUCCESS
    
    if (successBalance >= tokensToSell) {
      const sellTx = await taskMarket.connect(trader1).sellSuccess(tokensToSell);
      await sellTx.wait();
      console.log("✅ Venta parcial completada");
      
      // Verificar nuevos precios
      successPrice = await taskMarket.getSuccessPrice();
      failurePrice = await taskMarket.getFailurePrice();
      console.log(`📊 Precios después de venta: SUCCESS ${successPrice}% | FAILURE ${failurePrice}%`);
      
      // Verificar nuevos balances
      const newSuccessBalance = await SuccessTokenContract.balanceOf(trader1.address);
      console.log(`💰 Nuevo balance SUCCESS: ${ethers.formatUnits(newSuccessBalance, 18)} tokens`);
    }

    console.log("\n🎉 ¡Pruebas de P&L completadas!");
    console.log("📝 Verifica la consola del frontend para ver si los valores se actualizan correctamente");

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

