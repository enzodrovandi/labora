const { ethers } = require("hardhat");

// Direcciones de los contratos desplegados
const ADDRESSES = {
  MarketFactory: "0xCace1b78160AE76398F486c8a18044da0d66d86D",
  TestToken: "0xF8e31cb472bc70500f08Cd84917E5A1912Ec8397"
};

async function main() {
  console.log("🎯 DEMOSTRACIÓN: AMM Realista - Labora");
  console.log("=====================================");
  console.log("📊 Simulando un mercado de predicción real con precios dinámicos");
  
  const [deployer, client, freelancer, resolver, trader1, trader2, trader3, trader4] = await ethers.getSigners();
  
  console.log("\n👥 Participantes del mercado:");
  console.log("- Cliente:", client.address);
  console.log("- Freelancer:", freelancer.address);
  console.log("- Resolver:", resolver.address);
  console.log("- Trader 1 (Optimista):", trader1.address);
  console.log("- Trader 2 (Pesimista):", trader2.address);
  console.log("- Trader 3 (Neutral):", trader3.address);
  console.log("- Trader 4 (Especulador):", trader4.address);

  // Conectar a los contratos
  const MarketFactory = await ethers.getContractFactory("MarketFactory");
  const TaskMarket = await ethers.getContractFactory("TaskMarket");
  const TestERC20 = await ethers.getContractFactory("TestERC20");
  
  const marketFactory = MarketFactory.attach(ADDRESSES.MarketFactory);
  const testToken = TestERC20.attach(ADDRESSES.TestToken);

  try {
    // 1. Crear un mercado realista
    console.log("\n📦 Creando mercado de predicción realista...");
    const rewardAmount = ethers.parseUnits("2000", 6); // 2,000 TUSDC - mercado mediano
    
    const tx = await marketFactory.connect(client).createMarket(
      "🚀 Desarrollar App DeFi Completa - Mercado de Predicción",
      "1. Smart contracts auditados\n2. Frontend React moderno\n3. Tests E2E completos\n4. Documentación técnica\n5. Deploy en testnet",
      "- Código fuente en GitHub\n- Auditoría de seguridad\n- Demo funcional\n- Documentación de usuario\n- Video explicativo",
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
    console.log("💰 Recompensa:", "2,000 TUSDC");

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

    // 4. Precios iniciales
    console.log("\n📊 MERCADO ABIERTO PARA TRADING");
    console.log("=====================================");
    let successPrice = await taskMarket.getSuccessPrice();
    let failurePrice = await taskMarket.getFailurePrice();
    console.log(`💹 Precios iniciales: SUCCESS ${successPrice}% | FAILURE ${failurePrice}%`);
    console.log("💡 Mercado en equilibrio 50/50 - listo para descubrimiento de precios");

    // 5. RONDA 1: Optimismo inicial
    console.log("\n🎲 RONDA 1: Optimismo Inicial");
    console.log("-------------------------------------");
    
    // Trader optimista compra SUCCESS
    const optimisticAmount = ethers.parseUnits("300", 6);
    let approveTx = await testToken.connect(trader1).approve(marketAddress, optimisticAmount);
    await approveTx.wait();
    
    const buyOptimistic = await taskMarket.connect(trader1).buySuccess(optimisticAmount);
    await buyOptimistic.wait();
    
    successPrice = await taskMarket.getSuccessPrice();
    failurePrice = await taskMarket.getFailurePrice();
    console.log(`📈 Trader optimista compra 300 TUSDC en SUCCESS`);
    console.log(`💹 Nuevos precios: SUCCESS ${successPrice}% | FAILURE ${failurePrice}%`);
    console.log(`📊 Cambio: SUCCESS +${Number(successPrice) - 50}% | FAILURE ${Number(failurePrice) - 50}%`);

    // 6. RONDA 2: Dudas aparecen
    console.log("\n🎲 RONDA 2: Aparecen Dudas");
    console.log("-------------------------------------");
    
    // Trader pesimista compra FAILURE
    const pessimisticAmount = ethers.parseUnits("200", 6);
    approveTx = await testToken.connect(trader2).approve(marketAddress, pessimisticAmount);
    await approveTx.wait();
    
    const buyPessimistic = await taskMarket.connect(trader2).buyFailure(pessimisticAmount);
    await buyPessimistic.wait();
    
    successPrice = await taskMarket.getSuccessPrice();
    failurePrice = await taskMarket.getFailurePrice();
    console.log(`📉 Trader pesimista compra 200 TUSDC en FAILURE`);
    console.log(`💹 Nuevos precios: SUCCESS ${successPrice}% | FAILURE ${failurePrice}%`);
    console.log(`📊 Cambio: SUCCESS ${Number(successPrice) - 50}% | FAILURE +${Number(failurePrice) - 50}%`);

    // 7. RONDA 3: Volatilidad
    console.log("\n🎲 RONDA 3: Volatilidad del Mercado");
    console.log("-------------------------------------");
    
    // Trader neutral compra SUCCESS
    const neutralAmount = ethers.parseUnits("150", 6);
    approveTx = await testToken.connect(trader3).approve(marketAddress, neutralAmount);
    await approveTx.wait();
    
    const buyNeutral = await taskMarket.connect(trader3).buySuccess(neutralAmount);
    await buyNeutral.wait();
    
    successPrice = await taskMarket.getSuccessPrice();
    failurePrice = await taskMarket.getFailurePrice();
    console.log(`📊 Trader neutral compra 150 TUSDC en SUCCESS`);
    console.log(`💹 Nuevos precios: SUCCESS ${successPrice}% | FAILURE ${failurePrice}%`);

    // 8. RONDA 4: Especulación
    console.log("\n🎲 RONDA 4: Especulación Intensiva");
    console.log("-------------------------------------");
    
    // Especulador hace trading grande
    const specAmount = ethers.parseUnits("500", 6);
    approveTx = await testToken.connect(trader4).approve(marketAddress, specAmount);
    await approveTx.wait();
    
    const buySpec = await taskMarket.connect(trader4).buySuccess(specAmount);
    await buySpec.wait();
    
    successPrice = await taskMarket.getSuccessPrice();
    failurePrice = await taskMarket.getFailurePrice();
    console.log(`🎯 Especulador compra 500 TUSDC en SUCCESS`);
    console.log(`💹 Nuevos precios: SUCCESS ${successPrice}% | FAILURE ${failurePrice}%`);
    console.log(`📊 Cambio dramático: SUCCESS +${Number(successPrice) - 50}% | FAILURE ${Number(failurePrice) - 50}%`);

    // 9. RONDA 5: Corrección
    console.log("\n🎲 RONDA 5: Corrección del Mercado");
    console.log("-------------------------------------");
    
    // Venta para tomar ganancias
    const successToken = await taskMarket.successToken();
    const SuccessTokenContract = await ethers.getContractAt("OutcomeToken", successToken);
    const trader1Balance = await SuccessTokenContract.balanceOf(trader1.address);
    
    if (trader1Balance > 0) {
      const sellAmount = trader1Balance / 2n; // Vender la mitad
      const sellTx = await taskMarket.connect(trader1).sellSuccess(sellAmount);
      await sellTx.wait();
      
      successPrice = await taskMarket.getSuccessPrice();
      failurePrice = await taskMarket.getFailurePrice();
      console.log(`💰 Trader optimista vende la mitad de sus tokens SUCCESS`);
      console.log(`💹 Precios después de venta: SUCCESS ${successPrice}% | FAILURE ${failurePrice}%`);
    }

    // 10. Análisis final
    console.log("\n📈 ANÁLISIS FINAL DEL MERCADO");
    console.log("=====================================");
    
    const finalSuccessPrice = Number(successPrice);
    const finalFailurePrice = Number(failurePrice);
    const totalPrice = finalSuccessPrice + finalFailurePrice;
    
    console.log(`📊 Precios finales: SUCCESS ${finalSuccessPrice}% | FAILURE ${finalFailurePrice}%`);
    console.log(`📊 Total: ${totalPrice}% (debe ser ~100%)`);
    
    // Calcular métricas del mercado
    const successChange = finalSuccessPrice - 50;
    const failureChange = finalFailurePrice - 50;
    const maxChange = Math.max(Math.abs(successChange), Math.abs(failureChange));
    
    console.log(`📈 Cambio máximo de precio: ${maxChange}%`);
    console.log(`💡 Sentimiento del mercado: ${successChange > 0 ? 'OPTIMISTA' : 'PESIMISTA'}`);
    
    // Evaluar la calidad del AMM
    if (maxChange >= 10) {
      console.log("✅ AMM EXCELENTE: Precios muy sensibles al trading");
    } else if (maxChange >= 5) {
      console.log("✅ AMM BUENO: Precios sensibles al trading");
    } else if (maxChange >= 2) {
      console.log("⚠️ AMM ACEPTABLE: Precios moderadamente sensibles");
    } else {
      console.log("❌ AMM MEJORABLE: Precios poco sensibles al trading");
    }

    // 11. Simular resolución
    console.log("\n🎯 SIMULANDO RESOLUCIÓN DEL MERCADO");
    console.log("=====================================");
    
    // Freelancer entrega trabajo
    console.log("📝 Freelancer entrega el trabajo...");
    const submitTx = await taskMarket.connect(freelancer).submitWork("https://github.com/freelancer/defi-app-complete");
    await submitTx.wait();
    console.log("✅ Trabajo entregado");
    
    // Resolver evalúa (simulando éxito)
    console.log("⚖️ Resolver evalúa el trabajo...");
    const resolveTx = await taskMarket.connect(resolver).resolveMarket(true); // Éxito
    await resolveTx.wait();
    console.log("✅ Mercado resuelto como EXITOSO");
    
    // Mostrar ganadores
    console.log("\n🏆 GANADORES DEL MERCADO:");
    console.log("=====================================");
    
    const traders = [trader1, trader2, trader3, trader4];
    const traderNames = ["Optimista", "Pesimista", "Neutral", "Especulador"];
    
    for (let i = 0; i < traders.length; i++) {
      const userShares = await taskMarket.userSuccessShares(traders[i].address);
      if (userShares > 0) {
        console.log(`🎉 ${traderNames[i]}: ${ethers.formatUnits(userShares, 18)} tokens SUCCESS (GANADOR)`);
      } else {
        console.log(`😔 ${traderNames[i]}: Sin tokens SUCCESS (PERDEDOR)`);
      }
    }

    console.log("\n🎊 ¡DEMOSTRACIÓN COMPLETADA!");
    console.log("📝 El AMM de Labora funciona como un mercado de predicción real");
    console.log("💡 Los precios se descubren dinámicamente a través del trading");
    console.log("🚀 ¡Labora está listo para revolucionar el freelancing!");

  } catch (error) {
    console.error("❌ Error en la demostración:", error);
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

