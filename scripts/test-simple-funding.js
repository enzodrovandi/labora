const { ethers } = require("hardhat");

async function main() {
  console.log("🧪 PRUEBA SIMPLE DE FONDEAR");
  console.log("============================");

  // Obtener cuentas
  const [deployer, client, freelancer, resolver] = await ethers.getSigners();
  
  console.log("📝 Cuentas:");
  console.log(`- Client: ${client.address}`);
  console.log(`- Resolver: ${resolver.address}`);

  // Obtener contratos
  const MarketFactory = await ethers.getContractFactory("MarketFactory");
  const TestERC20 = await ethers.getContractFactory("TestERC20");
  
  // Obtener direcciones de contratos desplegados
  const marketFactoryAddress = "0x95401dc811bb5740090279Ba06cfA8fcF6113778";
  const testTokenAddress = "0x70e0bA845a1A0F2DA3359C97E0285013525FFC49";
  
  const marketFactory = MarketFactory.attach(marketFactoryAddress);
  const testToken = TestERC20.attach(testTokenAddress);

  // Crear un nuevo mercado
  console.log("\n📦 Creando mercado...");
  const rewardAmount = ethers.parseUnits("1000", 6);
  
  const createTx = await marketFactory.connect(client).createMarket(
    "Prueba Simple",
    "Requisitos",
    "Entregables",
    resolver.address,
    testTokenAddress,
    rewardAmount
  );
  await createTx.wait();
  
  const newMarketId = Number(await marketFactory.marketCount()) - 1;
  const marketInfo = await marketFactory.getMarketInfo(newMarketId);
  console.log(`✅ Mercado creado: ${marketInfo.marketAddress}`);

  // Verificar estado inicial
  const TaskMarket = await ethers.getContractFactory("TaskMarket");
  const taskMarket = TaskMarket.attach(marketInfo.marketAddress);
  const initialState = await taskMarket.currentState();
  console.log(`📊 Estado inicial: ${initialState}`);

  // Verificar balance inicial del contrato
  const initialBalance = await testToken.balanceOf(marketInfo.marketAddress);
  console.log(`💰 Balance inicial del contrato: ${ethers.formatUnits(initialBalance, 6)} TUSDC`);

  // Fondear el mercado
  console.log("\n💸 Fondeando mercado...");
  
  const approveTx = await testToken.connect(client).approve(marketInfo.marketAddress, rewardAmount);
  await approveTx.wait();
  
  const fundTx = await taskMarket.connect(client).fundMarket();
  await fundTx.wait();
  
  console.log("✅ Mercado fondeado");

  // Verificar estado final
  const finalState = await taskMarket.currentState();
  console.log(`📊 Estado final: ${finalState} (tipo: ${typeof finalState})`);

  // Verificar balance final del contrato
  const finalBalance = await testToken.balanceOf(marketInfo.marketAddress);
  console.log(`💰 Balance final del contrato: ${ethers.formatUnits(finalBalance, 6)} TUSDC`);

  // Verificar si está fondeado
  const isFunded = finalBalance >= rewardAmount;
  console.log(`💰 Mercado fondeado: ${isFunded}`);

  console.log("\n🎯 RESULTADO:");
  console.log("=============");
  console.log(`Debug: finalState = ${finalState}, isFunded = ${isFunded}`);
  console.log(`Debug: finalState === 0 = ${finalState === 0}`);
  console.log(`Debug: Number(finalState) === 0 = ${Number(finalState) === 0}`);
  console.log(`Debug: finalState === 0 && isFunded = ${finalState === 0 && isFunded}`);
  
  if (Number(finalState) === 0 && isFunded) {
    console.log("✅ ÉXITO: El mercado está en estado Open y fondeado");
    console.log("✅ El botón de fondear se deshabilitará correctamente");
  } else {
    console.log("❌ FALLO: Hay un problema");
  }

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
