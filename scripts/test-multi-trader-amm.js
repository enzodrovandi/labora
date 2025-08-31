const { ethers } = require("hardhat");

// Direcciones de los contratos redespliegados
const ADDRESSES = {
  MarketFactory: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
  TestToken: "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0"
};

async function main() {
  console.log("🚀 TEST MULTI-TRADER DEL NUEVO ALGORITMO AMM");
  console.log("============================================");
  
  const [deployer, client, freelancer, resolver, bigTrader, mediumTrader, smallTrader] = await ethers.getSigners();
  
  console.log("👥 Participantes:");
  console.log(`- Cliente: ${client.address}`);
  console.log(`- BigTrader (SUCCESS): ${bigTrader.address}`);
  console.log(`- MediumTrader (FAILURE): ${mediumTrader.address}`);
  console.log(`- SmallTrader (SUCCESS): ${smallTrader.address}`);

  // Conectar a contratos
  const MarketFactory = await ethers.getContractFactory("MarketFactory");
  const TestERC20 = await ethers.getContractFactory("TestERC20");
  const TaskMarket = await ethers.getContractFactory("TaskMarket");
  
  const marketFactory = MarketFactory.attach(ADDRESSES.MarketFactory);
  const testToken = TestERC20.attach(ADDRESSES.TestToken);

  // 1. Distribuir tokens
  console.log("\n💰 Distribuyendo tokens...");
  const bigAmount = ethers.parseUnits("10000", 6); // 10,000 TUSDC
  const mediumAmount = ethers.parseUnits("3000", 6); // 3,000 TUSDC
  const smallAmount = ethers.parseUnits("500", 6); // 500 TUSDC
  const clientAmount = ethers.parseUnits("20000", 6); // 20,000 TUSDC
  
  await testToken.mint(client.address, clientAmount);
  await testToken.mint(bigTrader.address, bigAmount);
  await testToken.mint(mediumTrader.address, mediumAmount);
  await testToken.mint(smallTrader.address, smallAmount);
  
  console.log("✅ Tokens distribuidos:");
  console.log(`   Cliente: ${ethers.formatUnits(clientAmount, 6)} TUSDC`);
  console.log(`   BigTrader: ${ethers.formatUnits(bigAmount, 6)} TUSDC`);
  console.log(`   MediumTrader: ${ethers.formatUnits(mediumAmount, 6)} TUSDC`);
  console.log(`   SmallTrader: ${ethers.formatUnits(smallAmount, 6)} TUSDC`);

  // 2. Aprobar resolver
  console.log("\n⚙️ Aprobando resolver...");
  await marketFactory.setResolverApproval(resolver.address, true);
  console.log("✅ Resolver aprobado");

  // 3. Crear mercado
  console.log("\n📦 Creando mercado multi-trader...");
  const rewardAmount = ethers.parseUnits("5000", 6); // 5,000 TUSDC reward
  
  const tx = await marketFactory.connect(client).createMarket(
    "🎯 MULTI-TRADER TEST - DeFi Dashboard",
    "1. Frontend moderno\n2. Integración Web3\n3. Analytics avanzados\n4. Tests completos",
    "- Dashboard funcional\n- Código fuente\n- Documentación\n- Demo en vivo",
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
  console.log(`✅ Mercado ${marketId} creado: ${marketAddress}`);

  // 4. Financiar mercado
  console.log("\n💸 Financiando mercado...");
  const taskMarket = TaskMarket.attach(marketAddress);
  
  await testToken.connect(client).approve(marketAddress, rewardAmount);
  await taskMarket.connect(client).fundMarket();
  console.log("✅ Mercado financiado");

  // 5. Freelancer acepta
  console.log("\n👷 Freelancer acepta...");
  await taskMarket.connect(freelancer).acceptTask();
  console.log("✅ Tarea aceptada");

  // 6. Estado inicial
  console.log("\n📊 Estado inicial del AMM:");
  const initialStats = await taskMarket.getMarketStats();
  console.log(`💧 Liquidez virtual: ${ethers.formatUnits(initialStats.totalVolume, 6)} TUSDC`);
  console.log(`📈 Precio SUCCESS: ${await taskMarket.getSuccessPrice()}%`);
  console.log(`📉 Precio FAILURE: ${await taskMarket.getFailurePrice()}%`);

  // 7. ROUND 1: SmallTrader apuesta pequeño por SUCCESS
  console.log("\n🎲 ROUND 1: SmallTrader apuesta por SUCCESS...");
  const smallInvestment = ethers.parseUnits("300", 6); // 300 TUSDC
  
  await testToken.connect(smallTrader).approve(marketAddress, smallInvestment);
  await taskMarket.connect(smallTrader).buySuccess(smallInvestment);
  
  const smallPosition1 = await taskMarket.getUserPosition(smallTrader.address);
  console.log(`✅ Inversión: ${ethers.formatUnits(smallInvestment, 6)} TUSDC`);
  console.log(`🎫 Shares: ${ethers.formatEther(smallPosition1.successShares)}`);
  console.log(`💰 Ganancias potenciales: ${ethers.formatUnits(smallPosition1.potentialSuccessWinnings, 6)} TUSDC`);
  console.log(`📈 Nuevo precio SUCCESS: ${await taskMarket.getSuccessPrice()}%`);

  // 8. ROUND 2: MediumTrader apuesta mediano por FAILURE
  console.log("\n🎲 ROUND 2: MediumTrader apuesta por FAILURE...");
  const mediumInvestment = ethers.parseUnits("2000", 6); // 2,000 TUSDC
  
  await testToken.connect(mediumTrader).approve(marketAddress, mediumInvestment);
  await taskMarket.connect(mediumTrader).buyFailure(mediumInvestment);
  
  const mediumPosition = await taskMarket.getUserPosition(mediumTrader.address);
  console.log(`✅ Inversión: ${ethers.formatUnits(mediumInvestment, 6)} TUSDC`);
  console.log(`🎫 Shares: ${ethers.formatEther(mediumPosition.failureShares)}`);
  console.log(`💰 Ganancias potenciales: ${ethers.formatUnits(mediumPosition.potentialFailureWinnings, 6)} TUSDC`);
  console.log(`📉 Nuevo precio FAILURE: ${await taskMarket.getFailurePrice()}%`);
  console.log(`📈 Nuevo precio SUCCESS: ${await taskMarket.getSuccessPrice()}%`);

  // 9. ROUND 3: BigTrader apuesta GRANDE por SUCCESS
  console.log("\n🎲 ROUND 3: BigTrader apuesta GRANDE por SUCCESS...");
  const bigInvestment = ethers.parseUnits("7000", 6); // 7,000 TUSDC
  
  await testToken.connect(bigTrader).approve(marketAddress, bigInvestment);
  await taskMarket.connect(bigTrader).buySuccess(bigInvestment);
  
  const bigPosition = await taskMarket.getUserPosition(bigTrader.address);
  console.log(`✅ Inversión: ${ethers.formatUnits(bigInvestment, 6)} TUSDC`);
  console.log(`🎫 Shares: ${ethers.formatEther(bigPosition.successShares)}`);
  console.log(`💰 Ganancias potenciales: ${ethers.formatUnits(bigPosition.potentialSuccessWinnings, 6)} TUSDC`);

  // 10. Estado final del trading
  console.log("\n📊 Estado final del trading:");
  const finalStats = await taskMarket.getMarketStats();
  const finalSuccessPrice = await taskMarket.getSuccessPrice();
  const finalFailurePrice = await taskMarket.getFailurePrice();
  
  const totalInvested = smallInvestment + mediumInvestment + bigInvestment;
  
  console.log(`💧 Liquidez total: ${ethers.formatUnits(finalStats.totalVolume, 6)} TUSDC`);
  console.log(`💰 Total invertido: ${ethers.formatUnits(totalInvested, 6)} TUSDC`);
  console.log(`📈 Precio final SUCCESS: ${finalSuccessPrice}%`);
  console.log(`📉 Precio final FAILURE: ${finalFailurePrice}%`);
  console.log(`✅ Pool SUCCESS: ${ethers.formatUnits(finalStats.successVolume, 6)} TUSDC`);
  console.log(`❌ Pool FAILURE: ${ethers.formatUnits(finalStats.failureVolume, 6)} TUSDC`);

  // 11. Resolver como EXITOSO
  console.log("\n⚖️ Resolviendo como EXITOSO...");
  await taskMarket.connect(freelancer).submitWork("https://github.com/freelancer/defi-dashboard");
  await taskMarket.connect(resolver).resolveMarket(true); // SUCCESS wins!
  console.log("🎉 ¡MERCADO RESUELTO COMO EXITOSO!");
  console.log("🏆 Los holders de tokens SUCCESS han ganado!");

  // 12. Verificar ganancias finales
  console.log("\n🎯 Verificando ganancias de cada trader:");
  
  const finalSmallPosition = await taskMarket.getUserPosition(smallTrader.address);
  const finalMediumPosition = await taskMarket.getUserPosition(mediumTrader.address);
  const finalBigPosition = await taskMarket.getUserPosition(bigTrader.address);
  
  console.log("\n🏆 GANADORES (SUCCESS traders):");
  console.log(`   SmallTrader: ${ethers.formatUnits(finalSmallPosition.potentialSuccessWinnings, 6)} TUSDC reclamables`);
  console.log(`   BigTrader: ${ethers.formatUnits(finalBigPosition.potentialSuccessWinnings, 6)} TUSDC reclamables`);
  
  console.log("\n😔 PERDEDORES (FAILURE traders):");
  console.log(`   MediumTrader: 0 TUSDC reclamables (apostó por FAILURE)`);

  // 13. SmallTrader reclama
  console.log("\n💰 SmallTrader reclama ganancias...");
  const smallBalanceBefore = await testToken.balanceOf(smallTrader.address);
  await taskMarket.connect(smallTrader).redeemWinnings();
  const smallBalanceAfter = await testToken.balanceOf(smallTrader.address);
  const smallWinnings = smallBalanceAfter - smallBalanceBefore;
  
  console.log(`💳 Balance antes: ${ethers.formatUnits(smallBalanceBefore, 6)} TUSDC`);
  console.log(`💳 Balance después: ${ethers.formatUnits(smallBalanceAfter, 6)} TUSDC`);
  console.log(`🎉 GANANCIAS: ${ethers.formatUnits(smallWinnings, 6)} TUSDC`);
  console.log(`📊 ROI: ${((Number(ethers.formatUnits(smallWinnings, 6)) / Number(ethers.formatUnits(smallInvestment, 6))) * 100).toFixed(2)}%`);

  // 14. BigTrader reclama
  console.log("\n💰 BigTrader reclama ganancias...");
  const bigBalanceBefore = await testToken.balanceOf(bigTrader.address);
  await taskMarket.connect(bigTrader).redeemWinnings();
  const bigBalanceAfter = await testToken.balanceOf(bigTrader.address);
  const bigWinnings = bigBalanceAfter - bigBalanceBefore;
  
  console.log(`💳 Balance antes: ${ethers.formatUnits(bigBalanceBefore, 6)} TUSDC`);
  console.log(`💳 Balance después: ${ethers.formatUnits(bigBalanceAfter, 6)} TUSDC`);
  console.log(`🎉 GANANCIAS: ${ethers.formatUnits(bigWinnings, 6)} TUSDC`);
  console.log(`📊 ROI: ${((Number(ethers.formatUnits(bigWinnings, 6)) / Number(ethers.formatUnits(bigInvestment, 6))) * 100).toFixed(2)}%`);

  // 15. Análisis final
  console.log("\n🎊 ANÁLISIS FINAL DEL NUEVO AMM");
  console.log("===============================");
  console.log(`💰 Total invertido por todos: ${ethers.formatUnits(totalInvested, 6)} TUSDC`);
  console.log(`🏆 Total ganado por SUCCESS: ${ethers.formatUnits(smallWinnings + bigWinnings, 6)} TUSDC`);
  console.log(`😔 Perdido por FAILURE: ${ethers.formatUnits(mediumInvestment, 6)} TUSDC`);
  
  console.log("\n📈 PERFORMANCE POR TAMAÑO DE INVERSIÓN:");
  console.log(`💸 SmallTrader (${ethers.formatUnits(smallInvestment, 6)} TUSDC) → ${ethers.formatUnits(smallWinnings, 6)} TUSDC ganó`);
  console.log(`💸 BigTrader (${ethers.formatUnits(bigInvestment, 6)} TUSDC) → ${ethers.formatUnits(bigWinnings, 6)} TUSDC ganó`);
  
  console.log("\n✅ BENEFICIOS DEL NUEVO AMM:");
  console.log("- ✅ Funciona con inversiones pequeñas y grandes");
  console.log("- ✅ Distribución justa basada en shares proporcionales");
  console.log("- ✅ Sin problemas de tokens microscópicos");
  console.log("- ✅ Liquidez virtual estable (100,000 TUSDC)");
  console.log("- ✅ Precios realistas y acotados");
  console.log("- ✅ Ganancias reales y reclamables");

  console.log("\n🦊 CUENTAS PARA METAMASK:");
  console.log("========================");
  console.log(`🏆 SmallTrader (GANÓ ${ethers.formatUnits(smallWinnings, 6)} TUSDC):`);
  console.log(`   Dirección: ${smallTrader.address}`);
  console.log(`   Clave privada: 0x8b3a350cf5c34c9194ca85829a2df0ec3153be0318b5e2d3348e872092edffba`);
  
  console.log(`🏆 BigTrader (GANÓ ${ethers.formatUnits(bigWinnings, 6)} TUSDC):`);
  console.log(`   Dirección: ${bigTrader.address}`);
  console.log(`   Clave privada: 0x47e179ec197488593b187f80a00eb0da91f1b9d0b13f8733639f19c30a34926a`);
  
  console.log(`😔 MediumTrader (PERDIÓ ${ethers.formatUnits(mediumInvestment, 6)} TUSDC):`);
  console.log(`   Dirección: ${mediumTrader.address}`);
  console.log(`   Clave privada: 0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a`);

  return {
    marketId: marketId.toString(),
    marketAddress: marketAddress,
    smallTraderWinnings: ethers.formatUnits(smallWinnings, 6),
    bigTraderWinnings: ethers.formatUnits(bigWinnings, 6),
    totalVolume: ethers.formatUnits(finalStats.totalVolume, 6),
    successPrice: finalSuccessPrice.toString(),
    failurePrice: finalFailurePrice.toString()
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
