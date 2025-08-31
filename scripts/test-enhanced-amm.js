const { ethers } = require("hardhat");

// Direcciones de los contratos redespliegados
const ADDRESSES = {
  MarketFactory: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
  TestToken: "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0"
};

async function main() {
  console.log("🎯 PROBANDO NUEVO ALGORITMO AMM MEJORADO");
  console.log("=======================================");
  
  const [deployer, client, freelancer, resolver, trader1, trader2, smallTrader] = await ethers.getSigners();
  
  console.log("👥 Participantes del test:");
  console.log(`- Cliente: ${client.address}`);
  console.log(`- Freelancer: ${freelancer.address}`);
  console.log(`- Resolver: ${resolver.address}`);
  console.log(`- Trader1 (Inversor GRANDE): ${trader1.address}`);
  console.log(`- Trader2 (Inversor MEDIANO): ${trader2.address}`);
  console.log(`- SmallTrader (Inversor PEQUEÑO): ${smallTrader.address}`);

  // Conectar a contratos
  const MarketFactory = await ethers.getContractFactory("MarketFactory");
  const TestERC20 = await ethers.getContractFactory("TestERC20");
  const TaskMarket = await ethers.getContractFactory("TaskMarket");
  
  const marketFactory = MarketFactory.attach(ADDRESSES.MarketFactory);
  const testToken = TestERC20.attach(ADDRESSES.TestToken);

  // 1. Distribuir tokens para diferentes tamaños de trading
  console.log("\n💰 PASO 1: Distribuyendo tokens para diferentes perfiles...");
  
  const clientAmount = ethers.parseUnits("50000", 6); // 50,000 TUSDC
  const bigTraderAmount = ethers.parseUnits("20000", 6); // 20,000 TUSDC  
  const mediumTraderAmount = ethers.parseUnits("5000", 6); // 5,000 TUSDC
  const smallTraderAmount = ethers.parseUnits("100", 6); // 100 TUSDC
  
  await testToken.mint(client.address, clientAmount);
  await testToken.mint(trader1.address, bigTraderAmount);
  await testToken.mint(trader2.address, mediumTraderAmount);
  await testToken.mint(smallTrader.address, smallTraderAmount);
  
  console.log("✅ Tokens distribuidos:");
  console.log(`   Cliente: ${ethers.formatUnits(clientAmount, 6)} TUSDC`);
  console.log(`   Trader1 (BIG): ${ethers.formatUnits(bigTraderAmount, 6)} TUSDC`);
  console.log(`   Trader2 (MEDIUM): ${ethers.formatUnits(mediumTraderAmount, 6)} TUSDC`);
  console.log(`   SmallTrader: ${ethers.formatUnits(smallTraderAmount, 6)} TUSDC`);

  // 2. Cliente crea un mercado
  console.log("\n📦 PASO 2: Cliente crea un mercado con recompensa grande...");
  const rewardAmount = ethers.parseUnits("25000", 6); // 25,000 TUSDC reward
  
  const tx = await marketFactory.connect(client).createMarket(
    "🚀 PROYECTO ENHANCED AMM - Desarrollo de DeFi Platform",
    "1. Smart contracts seguros\n2. Frontend React avanzado\n3. Auditoría completa\n4. Documentación técnica\n5. Testing extensivo",
    "- Contratos deployados en mainnet\n- Frontend con todas las funcionalidades\n- Reporte de auditoría\n- Documentación completa\n- Suite de tests 100% coverage",
    resolver.address,
    ADDRESSES.TestToken,
    rewardAmount
  );
  
  const receipt = await tx.wait();
  const marketCreatedEvent = receipt.logs.find(
    log => log.fragment && log.fragment.name === "MarketCreated"
  );
  
  const marketAddress = marketCreatedEvent.args[1];
  const marketId = marketCreatedEvent.args[0];
  console.log(`✅ Mercado AMM ${marketId} creado: ${marketAddress}`);
  console.log(`🏆 Recompensa: ${ethers.formatUnits(rewardAmount, 6)} TUSDC`);

  // 3. Cliente financia el mercado
  console.log("\n💸 PASO 3: Cliente financia el mercado...");
  const taskMarket = TaskMarket.attach(marketAddress);
  
  await testToken.connect(client).approve(marketAddress, rewardAmount);
  await taskMarket.connect(client).fundMarket();
  console.log("✅ Mercado financiado con nuevo algoritmo AMM");

  // 4. Freelancer acepta
  console.log("\n👷 PASO 4: Freelancer acepta la tarea...");
  await taskMarket.connect(freelancer).acceptTask();
  console.log("✅ Tarea aceptada");

  // 5. Verificar estado inicial del AMM
  console.log("\n📊 PASO 5: Estado inicial del AMM...");
  const initialStats = await taskMarket.getMarketStats();
  console.log(`💧 Liquidez virtual total: ${ethers.formatUnits(initialStats.totalVolume, 6)} TUSDC`);
  console.log(`✅ Pool SUCCESS inicial: ${ethers.formatUnits(initialStats.successVolume, 6)} TUSDC`);
  console.log(`❌ Pool FAILURE inicial: ${ethers.formatUnits(initialStats.failureVolume, 6)} TUSDC`);
  
  const initialSuccessPrice = await taskMarket.getSuccessPrice();
  const initialFailurePrice = await taskMarket.getFailurePrice();
  console.log(`📈 Precio inicial SUCCESS: ${initialSuccessPrice}%`);
  console.log(`📉 Precio inicial FAILURE: ${initialFailurePrice}%`);

  // 6. Trading: SMALL TRADER apuesta pequeño
  console.log("\n💸 PASO 6: SmallTrader apuesta pequeño por SUCCESS...");
  const smallInvestment = ethers.parseUnits("50", 6); // 50 TUSDC
  
  await testToken.connect(smallTrader).approve(marketAddress, smallInvestment);
  await taskMarket.connect(smallTrader).buySuccess(smallInvestment);
  
  const smallPosition = await taskMarket.getUserPosition(smallTrader.address);
  console.log(`✅ SmallTrader invirtió: ${ethers.formatUnits(smallInvestment, 6)} TUSDC`);
  console.log(`🎫 Shares obtenidas: ${ethers.formatEther(smallPosition.successShares)}`);
  console.log(`💰 Ganancias potenciales: ${ethers.formatUnits(smallPosition.potentialSuccessWinnings, 6)} TUSDC`);

  // 7. Trading: MEDIUM TRADER apuesta mediano
  console.log("\n💸 PASO 7: Trader2 (MEDIUM) apuesta mediano por FAILURE...");
  const mediumInvestment = ethers.parseUnits("2000", 6); // 2,000 TUSDC
  
  await testToken.connect(trader2).approve(marketAddress, mediumInvestment);
  await taskMarket.connect(trader2).buyFailure(mediumInvestment);
  
  const mediumPosition = await taskMarket.getUserPosition(trader2.address);
  console.log(`✅ Trader2 invirtió: ${ethers.formatUnits(mediumInvestment, 6)} TUSDC`);
  console.log(`🎫 Shares obtenidas: ${ethers.formatEther(mediumPosition.failureShares)}`);
  console.log(`💰 Ganancias potenciales: ${ethers.formatUnits(mediumPosition.potentialFailureWinnings, 6)} TUSDC`);

  // 8. Trading: BIG TRADER apuesta grande
  console.log("\n💸 PASO 8: Trader1 (BIG) apuesta GRANDE por SUCCESS...");
  const bigInvestment = ethers.parseUnits("15000", 6); // 15,000 TUSDC
  
  await testToken.connect(trader1).approve(marketAddress, bigInvestment);
  await taskMarket.connect(trader1).buySuccess(bigInvestment);
  
  const bigPosition = await taskMarket.getUserPosition(trader1.address);
  console.log(`✅ Trader1 invirtió: ${ethers.formatUnits(bigInvestment, 6)} TUSDC`);
  console.log(`🎫 Shares obtenidas: ${ethers.formatEther(bigPosition.successShares)}`);
  console.log(`💰 Ganancias potenciales: ${ethers.formatUnits(bigPosition.potentialSuccessWinnings, 6)} TUSDC`);

  // 9. Ver estado del mercado después del trading
  console.log("\n📊 PASO 9: Estado del mercado después del trading...");
  const finalStats = await taskMarket.getMarketStats();
  const finalSuccessPrice = await taskMarket.getSuccessPrice();
  const finalFailurePrice = await taskMarket.getFailurePrice();
  
  console.log(`💧 Liquidez total: ${ethers.formatUnits(finalStats.totalVolume, 6)} TUSDC`);
  console.log(`✅ Pool SUCCESS: ${ethers.formatUnits(finalStats.successVolume, 6)} TUSDC`);
  console.log(`❌ Pool FAILURE: ${ethers.formatUnits(finalStats.failureVolume, 6)} TUSDC`);
  console.log(`📈 Precio final SUCCESS: ${finalSuccessPrice}%`);
  console.log(`📉 Precio final FAILURE: ${finalFailurePrice}%`);

  // 10. Freelancer entrega el trabajo
  console.log("\n📝 PASO 10: Freelancer entrega el trabajo...");
  await taskMarket.connect(freelancer).submitWork("https://github.com/freelancer/enhanced-defi-platform");
  console.log("✅ Trabajo entregado");

  // 11. Resolver marca como EXITOSO
  console.log("\n⚖️ PASO 11: Resolver marca como EXITOSO...");
  await taskMarket.connect(resolver).resolveMarket(true); // true = éxito
  console.log("🎉 ¡PROYECTO MARCADO COMO EXITOSO!");
  console.log("🏆 Los holders de tokens SUCCESS han ganado!");

  // 12. Verificar ganancias finales
  console.log("\n🎯 PASO 12: Verificando ganancias de cada trader...");
  
  const finalSmallPosition = await taskMarket.getUserPosition(smallTrader.address);
  const finalMediumPosition = await taskMarket.getUserPosition(trader2.address);
  const finalBigPosition = await taskMarket.getUserPosition(trader1.address);
  
  console.log("\n🏆 GANADORES (SUCCESS):");
  console.log(`   SmallTrader: ${ethers.formatUnits(finalSmallPosition.potentialSuccessWinnings, 6)} TUSDC reclamables`);
  console.log(`   Trader1 (BIG): ${ethers.formatUnits(finalBigPosition.potentialSuccessWinnings, 6)} TUSDC reclamables`);
  
  console.log("\n😔 PERDEDORES (FAILURE):");
  console.log(`   Trader2 (MEDIUM): 0 TUSDC reclamables (apostó por FAILURE)`);

  // 13. SmallTrader reclama sus ganancias pequeñas
  console.log("\n💰 PASO 13: SmallTrader reclama sus ganancias...");
  const smallBalanceBefore = await testToken.balanceOf(smallTrader.address);
  await taskMarket.connect(smallTrader).redeemWinnings();
  const smallBalanceAfter = await testToken.balanceOf(smallTrader.address);
  const smallWinnings = smallBalanceAfter - smallBalanceBefore;
  
  console.log(`💳 Balance antes: ${ethers.formatUnits(smallBalanceBefore, 6)} TUSDC`);
  console.log(`💳 Balance después: ${ethers.formatUnits(smallBalanceAfter, 6)} TUSDC`);
  console.log(`🎉 GANANCIAS RECLAMADAS: ${ethers.formatUnits(smallWinnings, 6)} TUSDC`);

  // 14. Big Trader reclama sus ganancias grandes
  console.log("\n💰 PASO 14: Trader1 (BIG) reclama sus ganancias...");
  const bigBalanceBefore = await testToken.balanceOf(trader1.address);
  await taskMarket.connect(trader1).redeemWinnings();
  const bigBalanceAfter = await testToken.balanceOf(trader1.address);
  const bigWinnings = bigBalanceAfter - bigBalanceBefore;
  
  console.log(`💳 Balance antes: ${ethers.formatUnits(bigBalanceBefore, 6)} TUSDC`);
  console.log(`💳 Balance después: ${ethers.formatUnits(bigBalanceAfter, 6)} TUSDC`);
  console.log(`🎉 GANANCIAS RECLAMADAS: ${ethers.formatUnits(bigWinnings, 6)} TUSDC`);

  // 15. Resumen final
  console.log("\n🎊 RESUMEN DEL NUEVO ALGORITMO AMM");
  console.log("==================================");
  console.log(`💰 Total invertido: ${ethers.formatUnits(smallInvestment + mediumInvestment + bigInvestment, 6)} TUSDC`);
  console.log(`🏆 Total ganado por SUCCESS: ${ethers.formatUnits(smallWinnings + bigWinnings, 6)} TUSDC`);
  console.log(`😔 Pérdidas de FAILURE: ${ethers.formatUnits(mediumInvestment, 6)} TUSDC`);
  
  console.log("\n✅ VENTAJAS DEL NUEVO AMM:");
  console.log("- ✅ Liquidez virtual de 100,000 TUSDC para estabilidad");
  console.log("- ✅ Shares proporcionales que escalan bien");
  console.log("- ✅ Ganancias justas para inversores pequeños y grandes");
  console.log("- ✅ Precios acotados entre 1% y 99%");
  console.log("- ✅ Sin problemas de tokens microscópicos");
  console.log("- ✅ Reclamo directo de ganancias reales");

  console.log("\n🦊 PARA PROBAR EN EL FRONTEND:");
  console.log("==============================");
  console.log("Importa estas cuentas en MetaMask:");
  console.log(`🏆 SmallTrader (GANÓ ${ethers.formatUnits(smallWinnings, 6)} TUSDC): ${smallTrader.address}`);
  console.log(`🏆 Trader1 (GANÓ ${ethers.formatUnits(bigWinnings, 6)} TUSDC): ${trader1.address}`);
  console.log(`😔 Trader2 (PERDIÓ): ${trader2.address}`);
  
  return {
    marketId: marketId.toString(),
    marketAddress: marketAddress,
    smallTraderWinnings: ethers.formatUnits(smallWinnings, 6),
    bigTraderWinnings: ethers.formatUnits(bigWinnings, 6),
    totalVolume: ethers.formatUnits(finalStats.totalVolume, 6)
  };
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
