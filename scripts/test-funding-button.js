const { ethers } = require("hardhat");

async function main() {
  console.log("🧪 PRUEBA DEL BOTÓN DE FONDEAR");
  console.log("=================================");

  // Obtener cuentas
  const [deployer, client, freelancer, resolver] = await ethers.getSigners();
  
  console.log("📝 Cuentas:");
  console.log(`- Deployer: ${deployer.address}`);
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

  console.log("\n📊 PASO 1: Verificando estado inicial...");
  const marketCount = await marketFactory.marketCount();
  console.log(`📈 Mercados existentes: ${marketCount}`);

  // Crear un nuevo mercado para la prueba
  console.log("\n📦 PASO 2: Cliente crea un nuevo mercado...");
  const rewardAmount = ethers.parseUnits("1000", 6); // 1000 TUSDC
  
  const createTx = await marketFactory.connect(client).createMarket(
    "Prueba del botón de fondear",
    "Requisitos de prueba",
    "Entregables de prueba",
    resolver.address,
    testTokenAddress,
    rewardAmount
  );
  await createTx.wait();
  
  const newMarketId = Number(await marketFactory.marketCount()) - 1;
  const marketInfo = await marketFactory.getMarketInfo(newMarketId);
  console.log(`✅ Mercado creado: ${marketInfo.marketAddress}`);
  console.log(`💰 Recompensa: ${ethers.formatUnits(marketInfo.rewardAmount, 6)} TUSDC`);

  // Verificar estado inicial (debe ser 0 - Open)
  const TaskMarket = await ethers.getContractFactory("TaskMarket");
  const taskMarket = TaskMarket.attach(marketInfo.marketAddress);
  const initialState = await taskMarket.currentState();
  console.log(`📊 Estado inicial: ${initialState} (0 = Open, 1 = WorkInProgress)`);

  // Fondear el mercado
  console.log("\n💸 PASO 3: Cliente financia el mercado...");
  
  // Aprobar tokens
  const approveTx = await testToken.connect(client).approve(marketInfo.marketAddress, rewardAmount);
  await approveTx.wait();
  
  // Fondear
  const fundTx = await taskMarket.connect(client).fundMarket();
  await fundTx.wait();
  
  console.log("✅ Mercado financiado");

  // Verificar estado después de fondear (debe seguir siendo 0 - Open)
  const finalState = await taskMarket.currentState();
  console.log(`📊 Estado final: ${finalState} (0 = Open, 1 = WorkInProgress)`);

  if (finalState === 0) {
    console.log("✅ CORRECTO: El mercado sigue en estado Open después de fondear");
    console.log("✅ El botón de fondear debería desaparecer en el frontend");
  } else {
    console.log("❌ ERROR: El mercado cambió al estado incorrecto");
  }

  // Verificar que el mercado está fondeado (verificando el balance del contrato)
  const contractBalance = await testToken.balanceOf(marketInfo.marketAddress);
  const isFunded = contractBalance >= rewardAmount;
  console.log(`💰 Balance del contrato: ${ethers.formatUnits(contractBalance, 6)} TUSDC`);
  console.log(`💰 Mercado fondeado: ${isFunded}`);

  console.log("\n🎯 RESULTADO DE LA PRUEBA:");
  console.log("==========================");
  if (finalState === 0 && isFunded) {
    console.log("✅ ÉXITO: El botón de fondear se deshabilitará correctamente");
    console.log("✅ El frontend mostrará el mensaje 'Mercado ya fondeado'");
  } else {
    console.log("❌ FALLO: Hay un problema con la lógica de estados");
  }

  console.log("\n🌐 FRONTEND READY!");
  console.log("==================");
  console.log("🔗 URL: http://localhost:3000");
  console.log("📊 Verifica en el frontend:");
  console.log("   - El mercado aparece en estado 'Abierto'");
  console.log("   - No hay botón de 'Fondear Mercado'");
  console.log("   - Aparece el mensaje 'Mercado ya fondeado'");
  console.log("   - Están disponibles los botones de trading");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
