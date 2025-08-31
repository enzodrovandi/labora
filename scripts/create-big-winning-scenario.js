const { ethers } = require("hardhat");

// Direcciones de los contratos desplegados
const ADDRESSES = {
  MarketFactory: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
  TestToken: "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0"
};

async function main() {
  console.log("🎯 CREANDO ESCENARIO CON GANANCIAS GRANDES PARA TRADER1");
  console.log("=======================================================");
  
  const [deployer, client, freelancer, resolver, trader1, trader2] = await ethers.getSigners();
  
  console.log("👥 Participantes:");
  console.log(`- Cliente: ${client.address}`);
  console.log(`- Freelancer: ${freelancer.address}`);
  console.log(`- Resolver: ${resolver.address}`);
  console.log(`- Trader1 (GANADOR): ${trader1.address}`);
  console.log(`- Trader2 (PERDEDOR): ${trader2.address}`);

  // Conectar a contratos
  const MarketFactory = await ethers.getContractFactory("MarketFactory");
  const TestERC20 = await ethers.getContractFactory("TestERC20");
  const TaskMarket = await ethers.getContractFactory("TaskMarket");
  
  const marketFactory = MarketFactory.attach(ADDRESSES.MarketFactory);
  const testToken = TestERC20.attach(ADDRESSES.TestToken);

  // 1. Dar más tokens a los traders
  console.log("\n💰 PASO 1: Distribuyendo tokens generosamente...");
  const bigAmount = ethers.parseUnits("50000", 6); // 50,000 TUSDC a cada uno
  
  await testToken.mint(client.address, bigAmount);
  await testToken.mint(trader1.address, bigAmount);
  await testToken.mint(trader2.address, bigAmount);
  
  console.log("✅ 50,000 TUSDC distribuido a cada participante");

  // 2. Cliente crea un mercado grande
  console.log("\n📦 PASO 2: Cliente crea mercado GRANDE...");
  const rewardAmount = ethers.parseUnits("10000", 6); // 10,000 TUSDC reward
  
  const tx = await marketFactory.connect(client).createMarket(
    "🚀 MEGA PROYECTO - Sistema Trading Avanzado",
    "1. Plataforma completa de trading\n2. IA para análisis\n3. API REST completa\n4. Frontend y backend\n5. Testing completo",
    "- Sistema completo deployado\n- Código en GitHub\n- Documentación técnica\n- Tests E2E\n- Demo funcional",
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
  console.log(`✅ MEGA Mercado ${marketId} creado: ${marketAddress}`);

  // 3. Cliente financia el mercado
  console.log("\n💸 PASO 3: Cliente financia el MEGA mercado...");
  const taskMarket = TaskMarket.attach(marketAddress);
  
  await testToken.connect(client).approve(marketAddress, rewardAmount);
  await taskMarket.connect(client).fundMarket();
  console.log("✅ MEGA mercado financiado");

  // 4. Freelancer acepta
  console.log("\n👷 PASO 4: Freelancer acepta la MEGA tarea...");
  await taskMarket.connect(freelancer).acceptTask();
  console.log("✅ MEGA tarea aceptada");

  // 5. TRADING GRANDE: Trader1 apuesta MUCHO por SUCCESS
  console.log("\n📈 PASO 5: Trader1 hace una MEGA apuesta por el ÉXITO...");
  const trader1BigInvestment = ethers.parseUnits("20000", 6); // 20,000 TUSDC!!!
  
  await testToken.connect(trader1).approve(marketAddress, trader1BigInvestment);
  await taskMarket.connect(trader1).buySuccess(trader1BigInvestment);
  
  console.log(`✅ Trader1 invirtió 20,000 TUSDC en SUCCESS`);

  // 6. Trading menor: Trader2 apuesta poco por FAILURE
  console.log("\n📉 PASO 6: Trader2 apuesta pequeño por el FRACASO...");
  const trader2SmallInvestment = ethers.parseUnits("2000", 6); // 2,000 TUSDC
  
  await testToken.connect(trader2).approve(marketAddress, trader2SmallInvestment);
  await taskMarket.connect(trader2).buyFailure(trader2SmallInvestment);
  
  console.log(`✅ Trader2 invirtió 2,000 TUSDC en FAILURE`);

  // 7. Ver precios después del trading
  console.log("\n📊 PASO 7: Precios del mercado después del MEGA trading...");
  const successPrice = await taskMarket.getSuccessPrice();
  const failurePrice = await taskMarket.getFailurePrice();
  console.log(`💹 Precio SUCCESS: ${successPrice}% (confianza en el éxito)`);
  console.log(`💹 Precio FAILURE: ${failurePrice}% (confianza en el fracaso)`);

  // 8. Verificar tokens obtenidos
  console.log("\n🎯 PASO 8: Verificando tokens obtenidos...");
  const successTokenAddress = await taskMarket.successToken();
  const failureTokenAddress = await taskMarket.failureToken();
  
  const OutcomeToken = await ethers.getContractFactory("OutcomeToken");
  const successToken = OutcomeToken.attach(successTokenAddress);
  const failureToken = OutcomeToken.attach(failureTokenAddress);
  
  const trader1SuccessTokens = await successToken.balanceOf(trader1.address);
  const trader2FailureTokens = await failureToken.balanceOf(trader2.address);
  
  console.log(`🎫 Trader1 SUCCESS tokens: ${ethers.formatEther(trader1SuccessTokens)}`);
  console.log(`🎫 Trader2 FAILURE tokens: ${ethers.formatEther(trader2FailureTokens)}`);

  // 9. Freelancer entrega el trabajo
  console.log("\n📝 PASO 9: Freelancer entrega el MEGA trabajo...");
  await taskMarket.connect(freelancer).submitWork("https://github.com/freelancer/mega-trading-platform");
  console.log("✅ MEGA trabajo entregado");

  // 10. Resolver marca como EXITOSO
  console.log("\n⚖️ PASO 10: Resolver marca como MEGA EXITOSO...");
  await taskMarket.connect(resolver).resolveMarket(true); // true = éxito
  console.log("🎉 ¡MEGA PROYECTO MARCADO COMO EXITOSO!");

  // 11. Verificar balances antes del reclamo
  console.log("\n💰 PASO 11: Balances ANTES del reclamo...");
  const trader1BalanceBefore = await testToken.balanceOf(trader1.address);
  const trader2BalanceBefore = await testToken.balanceOf(trader2.address);
  
  console.log(`💳 Trader1 TUSDC: ${ethers.formatUnits(trader1BalanceBefore, 6)} TUSDC`);
  console.log(`💳 Trader2 TUSDC: ${ethers.formatUnits(trader2BalanceBefore, 6)} TUSDC`);
  
  // Verificar tokens finales
  const trader1FinalSuccessTokens = await successToken.balanceOf(trader1.address);
  const trader2FinalFailureTokens = await failureToken.balanceOf(trader2.address);
  
  console.log(`🏆 GANADOR - Trader1: ${ethers.formatEther(trader1FinalSuccessTokens)} tokens SUCCESS`);
  console.log(`😔 PERDEDOR - Trader2: ${ethers.formatEther(trader2FinalFailureTokens)} tokens FAILURE`);

  // 12. Calcular ganancias esperadas
  const totalTradingPool = trader1BigInvestment + trader2SmallInvestment; // 22,000 TUSDC
  const expectedWinnings = ethers.formatUnits(totalTradingPool, 6);
  
  console.log(`💰 Pool total de trading: ${ethers.formatUnits(totalTradingPool, 6)} TUSDC`);
  console.log(`🎯 Ganancias esperadas para Trader1: ~${expectedWinnings} TUSDC`);

  // 13. Mostrar información para el frontend
  console.log("\n🎊 INFORMACIÓN PARA EL FRONTEND");
  console.log("===============================");
  console.log(`🆔 Market ID: ${marketId}`);
  console.log(`📍 Market Address: ${marketAddress}`);
  console.log(`🏆 Ganador: Trader1 (${trader1.address})`);
  console.log(`💰 Inversión Trader1: 20,000 TUSDC`);
  console.log(`💰 Inversión Trader2: 2,000 TUSDC`);
  console.log(`🎯 Estado: Resuelto como EXITOSO`);
  console.log(`🔗 Ganancias SIN RECLAMAR: ~${expectedWinnings} TUSDC`);

  console.log("\n🦊 PARA PROBAR EN EL FRONTEND:");
  console.log("==============================");
  console.log("1. Usa la cuenta Trader1 en MetaMask");
  console.log("2. Deberías ver ganancias GRANDES en el portfolio");
  console.log("3. Botón verde para reclamar ~22,000 TUSDC");
  console.log("4. ¡Esta vez las ganancias serán visibles!");
  
  return {
    marketId: marketId.toString(),
    marketAddress: marketAddress,
    trader1: trader1.address,
    trader2: trader2.address,
    expectedWinnings: expectedWinnings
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
