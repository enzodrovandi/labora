const { ethers } = require("hardhat");

// Direcciones de los contratos desplegados
const ADDRESSES = {
  MarketFactory: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
  TestToken: "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0"
};

async function main() {
  console.log("🎯 CREANDO ESCENARIO DE TRADING FRESCO PARA FRONTEND");
  console.log("==================================================");
  
  const [deployer, client, freelancer, resolver, trader1, trader2] = await ethers.getSigners();
  
  console.log("👥 Participantes:");
  console.log(`- Cliente: ${client.address}`);
  console.log(`- Freelancer: ${freelancer.address}`);
  console.log(`- Resolver: ${resolver.address}`);
  console.log(`- Trader1 (apostará SUCCESS): ${trader1.address}`);
  console.log(`- Trader2 (apostará FAILURE): ${trader2.address}`);

  // Conectar a contratos
  const MarketFactory = await ethers.getContractFactory("MarketFactory");
  const TestERC20 = await ethers.getContractFactory("TestERC20");
  const TaskMarket = await ethers.getContractFactory("TaskMarket");
  
  const marketFactory = MarketFactory.attach(ADDRESSES.MarketFactory);
  const testToken = TestERC20.attach(ADDRESSES.TestToken);

  // 1. Asegurar que el resolver está aprobado
  console.log("\n⚙️ PASO 1: Verificando resolver...");
  const isApproved = await marketFactory.isResolverApproved(resolver.address);
  if (!isApproved) {
    await marketFactory.setResolverApproval(resolver.address, true);
    console.log("✅ Resolver aprobado");
  } else {
    console.log("✅ Resolver ya está aprobado");
  }

  // 2. Distribuir tokens para trading
  console.log("\n💰 PASO 2: Distribuyendo tokens...");
  const tokenAmount = ethers.parseUnits("5000", 6); // 5,000 TUSDC a cada uno
  
  await testToken.mint(client.address, tokenAmount);
  await testToken.mint(trader1.address, tokenAmount);
  await testToken.mint(trader2.address, tokenAmount);
  
  console.log("✅ 5,000 TUSDC distribuido a cada participante");

  // 3. Cliente crea un nuevo mercado
  console.log("\n📦 PASO 3: Cliente crea mercado...");
  const rewardAmount = ethers.parseUnits("2000", 6); // 2,000 TUSDC reward
  
  const tx = await marketFactory.connect(client).createMarket(
    "🚀 NUEVO PROYECTO FRONTEND - App de Trading",
    "1. Interfaz React moderna\n2. Integración Web3 completa\n3. Dashboard responsivo\n4. Tests E2E",
    "- Aplicación completa deployada\n- Código fuente en GitHub\n- Documentación técnica\n- Demo en vivo",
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

  // 4. Cliente financia el mercado
  console.log("\n💸 PASO 4: Cliente financia el mercado...");
  const taskMarket = TaskMarket.attach(marketAddress);
  
  await testToken.connect(client).approve(marketAddress, rewardAmount);
  await taskMarket.connect(client).fundMarket();
  console.log("✅ Mercado financiado");

  // 5. Freelancer acepta
  console.log("\n👷 PASO 5: Freelancer acepta la tarea...");
  await taskMarket.connect(freelancer).acceptTask();
  console.log("✅ Tarea aceptada");

  // 6. Trading: Trader1 apuesta por SUCCESS
  console.log("\n📈 PASO 6: Trader1 apuesta por el ÉXITO...");
  const trader1Investment = ethers.parseUnits("800", 6); // 800 TUSDC
  
  await testToken.connect(trader1).approve(marketAddress, trader1Investment);
  await taskMarket.connect(trader1).buySuccess(trader1Investment);
  
  // Obtener direcciones de tokens de resultado
  const successTokenAddress = await taskMarket.successToken();
  const failureTokenAddress = await taskMarket.failureToken();
  
  const SuccessToken = await ethers.getContractFactory("OutcomeToken");
  const FailureToken = await ethers.getContractFactory("OutcomeToken");
  const successTokenContract = SuccessToken.attach(successTokenAddress);
  const failureTokenContract = FailureToken.attach(failureTokenAddress);
  
  const trader1SuccessTokens = await successTokenContract.balanceOf(trader1.address);
  console.log(`✅ Trader1 invirtió 800 TUSDC, obtuvo ${ethers.formatEther(trader1SuccessTokens)} tokens SUCCESS`);

  // 7. Trading: Trader2 apuesta por FAILURE
  console.log("\n📉 PASO 7: Trader2 apuesta por el FRACASO...");
  const trader2Investment = ethers.parseUnits("600", 6); // 600 TUSDC
  
  await testToken.connect(trader2).approve(marketAddress, trader2Investment);
  await taskMarket.connect(trader2).buyFailure(trader2Investment);
  
  const trader2FailureTokens = await failureTokenContract.balanceOf(trader2.address);
  console.log(`✅ Trader2 invirtió 600 TUSDC, obtuvo ${ethers.formatEther(trader2FailureTokens)} tokens FAILURE`);

  // 8. Ver precios después del trading
  console.log("\n📊 PASO 8: Precios del mercado después del trading...");
  const successPrice = await taskMarket.getSuccessPrice();
  const failurePrice = await taskMarket.getFailurePrice();
  console.log(`💹 Precio SUCCESS: ${successPrice}% (confianza en el éxito)`);
  console.log(`💹 Precio FAILURE: ${failurePrice}% (confianza en el fracaso)`);

  // 9. Freelancer entrega el trabajo
  console.log("\n📝 PASO 9: Freelancer entrega el trabajo...");
  await taskMarket.connect(freelancer).submitWork("https://github.com/freelancer/trading-app-demo");
  console.log("✅ Trabajo entregado");

  // 10. Resolver marca como EXITOSO
  console.log("\n⚖️ PASO 10: Resolver marca como EXITOSO...");
  await taskMarket.connect(resolver).resolveMarket(true); // true = éxito
  console.log("🎉 ¡PROYECTO MARCADO COMO EXITOSO!");

  // 11. Verificar ganancias
  console.log("\n🎯 PASO 11: Verificando ganancias...");
  
  const trader1FinalSuccessTokens = await successTokenContract.balanceOf(trader1.address);
  const trader2FinalFailureTokens = await failureTokenContract.balanceOf(trader2.address);
  
  console.log(`🏆 GANADOR - Trader1: ${ethers.formatEther(trader1FinalSuccessTokens)} tokens SUCCESS`);
  console.log(`😔 PERDEDOR - Trader2: ${ethers.formatEther(trader2FinalFailureTokens)} tokens FAILURE`);
  
  // Calcular ganancias esperadas para Trader1
  const totalTradingPool = trader1Investment + trader2Investment; // 800 + 600 = 1400 TUSDC
  const trader1Share = trader1Investment; // 800 TUSDC
  const expectedWinnings = (trader1Share * totalTradingPool) / trader1Investment; // Debería ser ~1400 TUSDC total
  
  console.log(`💰 Ganancias esperadas para Trader1: ~${ethers.formatUnits(expectedWinnings, 6)} TUSDC`);

  // 12. Mostrar resumen para el frontend
  console.log("\n🎊 RESUMEN PARA FRONTEND");
  console.log("========================");
  console.log(`🆔 Market ID: ${marketId}`);
  console.log(`📍 Market Address: ${marketAddress}`);
  console.log(`🏆 Ganador: Trader1 (${trader1.address})`);
  console.log(`😔 Perdedor: Trader2 (${trader2.address})`);
  console.log(`💰 Total invertido: ${ethers.formatUnits(totalTradingPool, 6)} TUSDC`);
  console.log(`🎯 Estado: Resuelto como EXITOSO`);
  console.log(`🔗 Ganancias SIN RECLAMAR disponibles para Trader1`);

  console.log("\n🦊 PARA PROBAR EN METAMASK:");
  console.log("============================");
  console.log("1. Importa la cuenta Trader1 (GANADOR):");
  console.log(`   Dirección: ${trader1.address}`);
  console.log("   Clave privada: 0x47e179ec197488593b187f80a00eb0da91f1b9d0b13f8733639f19c30a34926a");
  console.log("");
  console.log("2. Importa la cuenta Trader2 (PERDEDOR):");
  console.log(`   Dirección: ${trader2.address}`);
  console.log("   Clave privada: 0x8b3a350cf5c34c9194ca85829a2df0ec3153be0318b5e2d3348e872092edffba");
  console.log("");
  console.log("3. Cambia entre las cuentas en MetaMask y observa:");
  console.log("   - Portfolio actualizado automáticamente");
  console.log("   - Botón de 'Reclamar Ganancias' para Trader1");
  console.log("   - Sin ganancias para Trader2");
  
  return {
    marketId: marketId.toString(),
    marketAddress: marketAddress,
    trader1: trader1.address,
    trader2: trader2.address,
    totalInvested: ethers.formatUnits(totalTradingPool, 6)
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
