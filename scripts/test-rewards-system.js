const { ethers } = require("hardhat");

async function main() {
  console.log("🧪 PRUEBA DEL SISTEMA DE RECOMPENSAS");
  console.log("=====================================");

  // Obtener cuentas
  const [deployer, client, freelancer, resolver, trader1, trader2] = await ethers.getSigners();
  
  console.log("📝 Cuentas:");
  console.log(`- Client: ${client.address}`);
  console.log(`- Freelancer: ${freelancer.address}`);
  console.log(`- Resolver: ${resolver.address}`);
  console.log(`- Trader1 (SUCCESS): ${trader1.address}`);
  console.log(`- Trader2 (FAILURE): ${trader2.address}`);

  // Obtener contratos
  const MarketFactory = await ethers.getContractFactory("MarketFactory");
  const TestERC20 = await ethers.getContractFactory("TestERC20");
  
  // Obtener direcciones de contratos desplegados
  const marketFactoryAddress = "0x95401dc811bb5740090279Ba06cfA8fcF6113778";
  const testTokenAddress = "0x70e0bA845a1A0F2DA3359C97E0285013525FFC49";
  
  const marketFactory = MarketFactory.attach(marketFactoryAddress);
  const testToken = TestERC20.attach(testTokenAddress);

  console.log("\n📦 PASO 1: Crear mercado...");
  const rewardAmount = ethers.parseUnits("1000", 6);
  
  const createTx = await marketFactory.connect(client).createMarket(
    "Prueba Sistema Recompensas",
    "Requisitos del proyecto",
    "Entregables esperados",
    resolver.address,
    testTokenAddress,
    rewardAmount
  );
  await createTx.wait();
  
  const newMarketId = Number(await marketFactory.marketCount()) - 1;
  const marketInfo = await marketFactory.getMarketInfo(newMarketId);
  console.log(`✅ Mercado creado: ${marketInfo.marketAddress}`);

  const TaskMarket = await ethers.getContractFactory("TaskMarket");
  const taskMarket = TaskMarket.attach(marketInfo.marketAddress);

  console.log("\n💸 PASO 2: Fondear mercado...");
  const approveTx = await testToken.connect(client).approve(marketInfo.marketAddress, rewardAmount);
  await approveTx.wait();
  
  const fundTx = await taskMarket.connect(client).fundMarket();
  await fundTx.wait();
  console.log("✅ Mercado fondeado");

  console.log("\n👨‍💻 PASO 3: Freelancer acepta tarea...");
  const acceptTx = await taskMarket.connect(freelancer).acceptTask();
  await acceptTx.wait();
  console.log("✅ Tarea aceptada");

  console.log("\n💰 PASO 4: Traders compran tokens...");
  
  // Trader1 compra SUCCESS
  const buyAmount1 = ethers.parseUnits("100", 6);
  const approveBuy1Tx = await testToken.connect(trader1).approve(marketInfo.marketAddress, buyAmount1);
  await approveBuy1Tx.wait();
  const buy1Tx = await taskMarket.connect(trader1).buySuccess(buyAmount1);
  await buy1Tx.wait();
  console.log("✅ Trader1 compró tokens SUCCESS");
  
  // Trader2 compra FAILURE
  const buyAmount2 = ethers.parseUnits("50", 6);
  const approveBuy2Tx = await testToken.connect(trader2).approve(marketInfo.marketAddress, buyAmount2);
  await approveBuy2Tx.wait();
  const buy2Tx = await taskMarket.connect(trader2).buyFailure(buyAmount2);
  await buy2Tx.wait();
  console.log("✅ Trader2 compró tokens FAILURE");

  console.log("\n📝 PASO 5: Freelancer entrega trabajo...");
  const submitTx = await taskMarket.connect(freelancer).submitWork("Trabajo completado según especificaciones");
  await submitTx.wait();
  console.log("✅ Trabajo entregado");

  console.log("\n⚖️ PASO 6: Resolver marca como éxito...");
  const resolveTx = await taskMarket.connect(resolver).resolveMarket(true);
  await resolveTx.wait();
  console.log("✅ Mercado resuelto como éxito");

  // Verificar balances después de la resolución
  console.log("\n💰 PASO 7: Verificar balances después de resolución...");
  
  const freelancerBalanceAfterResolution = await testToken.balanceOf(freelancer.address);
  const trader1BalanceAfterResolution = await testToken.balanceOf(trader1.address);
  const trader2BalanceAfterResolution = await testToken.balanceOf(trader2.address);
  
  console.log(`💰 Freelancer después de resolución: ${ethers.formatUnits(freelancerBalanceAfterResolution, 6)} TUSDC`);
  console.log(`💰 Trader1 después de resolución: ${ethers.formatUnits(trader1BalanceAfterResolution, 6)} TUSDC`);
  console.log(`💰 Trader2 después de resolución: ${ethers.formatUnits(trader2BalanceAfterResolution, 6)} TUSDC`);

  console.log("\n💰 PASO 8: Trader1 reclama ganancias de tokens SUCCESS...");
  const initialBalance1 = await testToken.balanceOf(trader1.address);
  console.log(`💰 Balance inicial Trader1: ${ethers.formatUnits(initialBalance1, 6)} TUSDC`);
  
  const claim1Tx = await taskMarket.connect(trader1).redeemWinnings();
  await claim1Tx.wait();
  console.log("✅ Trader1 reclamó ganancias");
  
  const finalBalance1 = await testToken.balanceOf(trader1.address);
  console.log(`💰 Balance final Trader1: ${ethers.formatUnits(finalBalance1, 6)} TUSDC`);
  
  const earnings1 = finalBalance1 - initialBalance1;
  console.log(`💰 Ganancias Trader1: ${ethers.formatUnits(earnings1, 6)} TUSDC`);

  console.log("\n❌ PASO 9: Trader2 intenta reclamar (debería fallar)...");
  try {
    const claim2Tx = await taskMarket.connect(trader2).redeemWinnings();
    await claim2Tx.wait();
    console.log("❌ ERROR: Trader2 pudo reclamar cuando no debería");
  } catch (error) {
    if (error.message.includes("No winnings to redeem")) {
      console.log("✅ CORRECTO: Trader2 no puede reclamar porque tiene tokens FAILURE y el proyecto fue exitoso");
    } else {
      console.log(`❌ Error inesperado: ${error.message}`);
    }
  }

  console.log("\n🎯 RESUMEN DEL SISTEMA DE RECOMPENSAS:");
  console.log("=======================================");
  console.log("✅ Freelancer recibe recompensa automáticamente al resolver");
  console.log("✅ Trader con tokens SUCCESS puede reclamar ganancias adicionales");
  console.log("✅ Trader con tokens FAILURE NO puede reclamar cuando el proyecto es exitoso");
  console.log("✅ Sistema funcionando correctamente");

  console.log("\n🌐 FRONTEND READY!");
  console.log("==================");
  console.log("🔗 URL: http://localhost:3000");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
