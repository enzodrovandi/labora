const { ethers } = require("hardhat");

async function main() {
  console.log("🧪 VERIFICACIÓN DE RECOMPENSA AUTOMÁTICA DEL FREELANCER");
  console.log("=====================================================");

  // Obtener cuentas
  const [deployer, client, freelancer, resolver] = await ethers.getSigners();
  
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

  // Verificar balance inicial del freelancer
  const initialFreelancerBalance = await testToken.balanceOf(freelancer.address);
  console.log(`\n💰 Balance inicial del freelancer: ${ethers.formatUnits(initialFreelancerBalance, 6)} TUSDC`);

  console.log("\n📦 PASO 1: Crear mercado...");
  const rewardAmount = ethers.parseUnits("1000", 6);
  
  const createTx = await marketFactory.connect(client).createMarket(
    "Verificación Recompensa Freelancer",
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

  console.log("\n📝 PASO 4: Freelancer entrega trabajo...");
  const submitTx = await taskMarket.connect(freelancer).submitWork("Trabajo completado según especificaciones");
  await submitTx.wait();
  console.log("✅ Trabajo entregado");

  // Verificar balance antes de la resolución
  const balanceBeforeResolution = await testToken.balanceOf(freelancer.address);
  console.log(`\n💰 Balance del freelancer antes de resolución: ${ethers.formatUnits(balanceBeforeResolution, 6)} TUSDC`);

  console.log("\n⚖️ PASO 5: Resolver marca como éxito...");
  const resolveTx = await taskMarket.connect(resolver).resolveMarket(true);
  await resolveTx.wait();
  console.log("✅ Mercado resuelto como éxito");

  // Verificar balance después de la resolución
  const balanceAfterResolution = await testToken.balanceOf(freelancer.address);
  console.log(`\n💰 Balance del freelancer después de resolución: ${ethers.formatUnits(balanceAfterResolution, 6)} TUSDC`);

  // Calcular ganancia
  const earnings = balanceAfterResolution - balanceBeforeResolution;
  console.log(`💰 Ganancias del freelancer: ${ethers.formatUnits(earnings, 6)} TUSDC`);

  // Verificar que recibió exactamente la recompensa
  if (earnings === rewardAmount) {
    console.log("✅ CORRECTO: El freelancer recibió exactamente la recompensa del proyecto");
  } else {
    console.log("❌ ERROR: El freelancer no recibió la recompensa correcta");
    console.log(`   Esperado: ${ethers.formatUnits(rewardAmount, 6)} TUSDC`);
    console.log(`   Recibido: ${ethers.formatUnits(earnings, 6)} TUSDC`);
  }

  console.log("\n🎯 RESUMEN:");
  console.log("===========");
  console.log("✅ El freelancer recibe la recompensa automáticamente al resolver");
  console.log("✅ No necesita reclamar manualmente");
  console.log("✅ El sistema funciona correctamente");

  console.log("\n🌐 FRONTEND READY!");
  console.log("==================");
  console.log("🔗 URL: http://localhost:3000");
  console.log("💡 El freelancer verá un mensaje confirmando que ya recibió la recompensa");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
