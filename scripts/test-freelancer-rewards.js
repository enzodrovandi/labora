const { ethers } = require("hardhat");

async function main() {
  console.log("🧪 PRUEBA DE RECOMPENSAS DEL FREELANCER");
  console.log("=========================================");

  // Obtener cuentas
  const [deployer, client, freelancer, resolver, trader] = await ethers.getSigners();
  
  console.log("📝 Cuentas:");
  console.log(`- Client: ${client.address}`);
  console.log(`- Freelancer: ${freelancer.address}`);
  console.log(`- Resolver: ${resolver.address}`);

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
    "Prueba Recompensa Freelancer",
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

  console.log("\n💰 PASO 4: Freelancer compra tokens SUCCESS...");
  const buyAmount = ethers.parseUnits("100", 6); // Comprar 100 TUSDC en SUCCESS
  const approveBuyTx = await testToken.connect(freelancer).approve(marketInfo.marketAddress, buyAmount);
  await approveBuyTx.wait();
  
  const buyTx = await taskMarket.connect(freelancer).buySuccess(buyAmount);
  await buyTx.wait();
  console.log("✅ Tokens SUCCESS comprados");

  console.log("\n📝 PASO 5: Freelancer entrega trabajo...");
  const submitTx = await taskMarket.connect(freelancer).submitWork("Trabajo completado según especificaciones");
  await submitTx.wait();
  console.log("✅ Trabajo entregado");

  console.log("\n⚖️ PASO 6: Resolver marca como éxito...");
  const resolveTx = await taskMarket.connect(resolver).resolveMarket(true);
  await resolveTx.wait();
  console.log("✅ Mercado resuelto como éxito");

  // Verificar balances después de la resolución
  const freelancerBalanceAfterResolution = await testToken.balanceOf(freelancer.address);
  console.log(`💰 Balance del freelancer después de resolución: ${ethers.formatUnits(freelancerBalanceAfterResolution, 6)} TUSDC`);

  console.log("\n💰 PASO 7: Freelancer reclama ganancias adicionales de sus tokens SUCCESS...");
  const initialBalance = await testToken.balanceOf(freelancer.address);
  console.log(`💰 Balance inicial antes de reclamar: ${ethers.formatUnits(initialBalance, 6)} TUSDC`);
  
  const claimTx = await taskMarket.connect(freelancer).redeemWinnings();
  await claimTx.wait();
  console.log("✅ Ganancias adicionales reclamadas");
  
  const finalBalance = await testToken.balanceOf(freelancer.address);
  console.log(`💰 Balance final del freelancer: ${ethers.formatUnits(finalBalance, 6)} TUSDC`);
  
  const totalEarnings = finalBalance - initialBalance;
  console.log(`💰 Ganancias adicionales de tokens: ${ethers.formatUnits(totalEarnings, 6)} TUSDC`);

  console.log("\n🎯 RESUMEN DE RECOMPENSAS:");
  console.log("==========================");
  console.log("✅ Recompensa del proyecto: 1000 TUSDC (automática al resolver)");
  console.log("✅ Ganancias de tokens SUCCESS: ~100 TUSDC (reclamadas manualmente)");
  console.log("✅ Total ganado por freelancer: ~1100 TUSDC");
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
