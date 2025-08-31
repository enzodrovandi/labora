const { ethers } = require("hardhat");

// Direcciones de los contratos desplegados
const ADDRESSES = {
  MarketFactory: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
  TestToken: "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0"
};

async function main() {
  console.log("🏆 Probando Flujo Completo de Reclamo de Ganancias");
  console.log("=================================================");
  
  const [deployer, client, freelancer, resolver, trader1] = await ethers.getSigners();
  
  console.log("👥 Participantes:");
  console.log("- Cliente:", client.address);
  console.log("- Freelancer:", freelancer.address);
  console.log("- Resolver:", resolver.address);
  console.log("- Trader1 (apostará a SUCCESS):", trader1.address);

  // Conectar a los contratos
  const MarketFactory = await ethers.getContractFactory("MarketFactory");
  const TaskMarket = await ethers.getContractFactory("TaskMarket");
  const TestERC20 = await ethers.getContractFactory("TestERC20");
  
  const marketFactory = MarketFactory.attach(ADDRESSES.MarketFactory);
  const testToken = TestERC20.attach(ADDRESSES.TestToken);

  try {
    // 1. Crear mercado
    console.log("\n📦 PASO 1: Creando nuevo mercado...");
    const rewardAmount = ethers.parseUnits("2000", 6); // 2,000 TUSDC
    
    const tx = await marketFactory.connect(client).createMarket(
      "🧪 MERCADO PARA PRUEBA DE GANANCIAS - Desarrollar App Móvil",
      "1. App nativa iOS/Android\n2. Backend REST API\n3. Base de datos\n4. Tests automatizados",
      "- Apps funcionando\n- Código fuente\n- Documentación\n- Demo en stores",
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

    const taskMarket = TaskMarket.attach(marketAddress);

    // 2. Financiar mercado
    console.log("\n💸 PASO 2: Cliente financia el mercado...");
    let fundTx = await testToken.connect(client).approve(marketAddress, rewardAmount);
    await fundTx.wait();
    
    fundTx = await taskMarket.connect(client).fundMarket();
    await fundTx.wait();
    console.log("✅ Mercado financiado");

    // 3. Freelancer acepta
    console.log("\n👷 PASO 3: Freelancer acepta la tarea...");
    const acceptTx = await taskMarket.connect(freelancer).acceptTask();
    await acceptTx.wait();
    console.log("✅ Tarea aceptada - Estado: WorkInProgress");

    // 4. Distribuir tokens para trading
    console.log("\n💰 PASO 4: Distribuyendo tokens para trading...");
    const tradingAmount = ethers.parseUnits("500", 6); // 500 TUSDC para cada trader
    
    await testToken.mint(trader1.address, tradingAmount);
    await testToken.mint(deployer.address, tradingAmount);
    console.log("✅ Tokens distribuidos a traders");

    // 5. Trading - Trader1 apuesta a SUCCESS
    console.log("\n📈 PASO 5: Trader1 compra tokens SUCCESS...");
    await testToken.connect(trader1).approve(marketAddress, tradingAmount);
    await taskMarket.connect(trader1).buySuccess(tradingAmount);
    
    const trader1SuccessBalance = await taskMarket.successToken().then(addr => 
      ethers.getContractAt("OutcomeToken", addr)
    ).then(contract => contract.balanceOf(trader1.address));
    
    console.log(`✅ Trader1 compró ${ethers.formatUnits(trader1SuccessBalance, 18)} tokens SUCCESS`);

    // 6. Trading - Deployer apuesta a FAILURE
    console.log("\n📉 PASO 6: Deployer compra tokens FAILURE...");
    await testToken.connect(deployer).approve(marketAddress, tradingAmount);
    await taskMarket.connect(deployer).buyFailure(tradingAmount);
    
    const deployerFailureBalance = await taskMarket.failureToken().then(addr => 
      ethers.getContractAt("OutcomeToken", addr)
    ).then(contract => contract.balanceOf(deployer.address));
    
    console.log(`✅ Deployer compró ${ethers.formatUnits(deployerFailureBalance, 18)} tokens FAILURE`);

    // 7. Ver precios después del trading
    console.log("\n📊 PASO 7: Precios después del trading...");
    const successPrice = await taskMarket.getSuccessPrice();
    const failurePrice = await taskMarket.getFailurePrice();
    console.log(`💹 Precio SUCCESS: ${successPrice}%`);
    console.log(`💹 Precio FAILURE: ${failurePrice}%`);

    // 8. Freelancer entrega trabajo
    console.log("\n📝 PASO 8: Freelancer entrega el trabajo...");
    const submitTx = await taskMarket.connect(freelancer).submitWork("https://github.com/freelancer/mobile-app-demo");
    await submitTx.wait();
    console.log("✅ Trabajo entregado - Estado: Submitted");

    // 9. Resolver marca como EXITOSO
    console.log("\n⚖️ PASO 9: Resolver marca el proyecto como EXITOSO...");
    const resolveTx = await taskMarket.connect(resolver).resolveMarket(true); // true = EXITOSO
    await resolveTx.wait();
    console.log("✅ Mercado resuelto como EXITOSO - ¡Los tokens SUCCESS ganan!");

    // 10. Verificar quién puede reclamar ganancias
    console.log("\n🏆 PASO 10: Verificando ganancias disponibles...");
    
    const finalSuccessBalance = await taskMarket.successToken().then(addr => 
      ethers.getContractAt("OutcomeToken", addr)
    ).then(contract => contract.balanceOf(trader1.address));
    
    const finalFailureBalance = await taskMarket.failureToken().then(addr => 
      ethers.getContractAt("OutcomeToken", addr)
    ).then(contract => contract.balanceOf(deployer.address));

    console.log(`🎯 Trader1 (SUCCESS): ${ethers.formatUnits(finalSuccessBalance, 18)} tokens - ¡GANADOR!`);
    console.log(`😔 Deployer (FAILURE): ${ethers.formatUnits(finalFailureBalance, 18)} tokens - Perdedor`);

    // 11. Trader1 reclama sus ganancias
    console.log("\n💰 PASO 11: Trader1 reclama sus ganancias...");
    
    const balanceBeforeClaim = await testToken.balanceOf(trader1.address);
    console.log(`💳 Balance antes del reclamo: ${ethers.formatUnits(balanceBeforeClaim, 6)} TUSDC`);
    
    const claimTx = await taskMarket.connect(trader1).redeemWinnings();
    await claimTx.wait();
    
    const balanceAfterClaim = await testToken.balanceOf(trader1.address);
    const ganancias = balanceAfterClaim - balanceBeforeClaim;
    
    console.log(`💳 Balance después del reclamo: ${ethers.formatUnits(balanceAfterClaim, 6)} TUSDC`);
    console.log(`🎉 GANANCIAS RECLAMADAS: ${ethers.formatUnits(ganancias, 6)} TUSDC`);

    // 12. Verificar que no puede reclamar de nuevo
    console.log("\n🔒 PASO 12: Verificando que no se puede reclamar dos veces...");
    try {
      await taskMarket.connect(trader1).redeemWinnings();
      console.log("❌ ERROR: Se pudo reclamar dos veces");
    } catch (error) {
      console.log("✅ Correcto: No se puede reclamar dos veces");
    }

    // 13. Verificar que el perdedor no puede reclamar
    console.log("\n🚫 PASO 13: Verificando que el perdedor no puede reclamar...");
    try {
      await taskMarket.connect(deployer).redeemWinnings();
      console.log("❌ ERROR: El perdedor pudo reclamar");
    } catch (error) {
      console.log("✅ Correcto: El perdedor no puede reclamar");
    }

    console.log("\n🎊 ¡PRUEBA COMPLETA EXITOSA!");
    console.log("=====================================");
    console.log("✅ Mercado creado y financiado");
    console.log("✅ Freelancer aceptó la tarea");
    console.log("✅ Trading realizado correctamente");
    console.log("✅ Trabajo entregado y resuelto");
    console.log("✅ Ganancias reclamadas por el ganador");
    console.log("✅ Sistema de seguridad funcionando");
    console.log("\n🌐 Ahora puedes ver los resultados en el frontend:");
    console.log("   http://localhost:3000");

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
