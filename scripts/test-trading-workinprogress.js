const { ethers } = require("hardhat");

async function main() {
  console.log("🧪 PRUEBA DE TRADING EN WORKINPROGRESS");
  console.log("======================================");

  // Obtener cuentas
  const [deployer, client, freelancer, resolver, trader] = await ethers.getSigners();
  
  console.log("📝 Cuentas:");
  console.log(`- Client: ${client.address}`);
  console.log(`- Freelancer: ${freelancer.address}`);
  console.log(`- Resolver: ${resolver.address}`);
  console.log(`- Trader: ${trader.address}`);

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
    "Prueba Trading WorkInProgress",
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
  console.log(`📊 Estado inicial: ${initialState} (0 = Open)`);

  // Fondear el mercado
  console.log("\n💸 Fondeando mercado...");
  
  const approveTx = await testToken.connect(client).approve(marketInfo.marketAddress, rewardAmount);
  await approveTx.wait();
  
  const fundTx = await taskMarket.connect(client).fundMarket();
  await fundTx.wait();
  
  console.log("✅ Mercado fondeado");

  // Verificar estado después de fondear
  const stateAfterFunding = await taskMarket.currentState();
  console.log(`📊 Estado después de fondear: ${stateAfterFunding} (0 = Open)`);

  // Freelancer acepta la tarea
  console.log("\n👷 Freelancer acepta la tarea...");
  
  const acceptTx = await taskMarket.connect(freelancer).acceptTask();
  await acceptTx.wait();
  
  console.log("✅ Tarea aceptada");

  // Verificar estado después de aceptar
  const stateAfterAccept = await taskMarket.currentState();
  console.log(`📊 Estado después de aceptar: ${stateAfterAccept} (1 = WorkInProgress)`);

  // Verificar que el trading funciona en WorkInProgress
  console.log("\n📈 Probando trading en estado WorkInProgress...");
  
  // Dar tokens al trader
  const mintTx = await testToken.connect(trader).mint(trader.address, ethers.parseUnits("1000", 6));
  await mintTx.wait();
  console.log("✅ Tokens dados al trader");

  // Aprobar tokens para trading
  const traderApproveTx = await testToken.connect(trader).approve(marketInfo.marketAddress, ethers.parseUnits("100", 6));
  await traderApproveTx.wait();
  console.log("✅ Tokens aprobados para trading");

  // Comprar tokens SUCCESS
  const buySuccessTx = await taskMarket.connect(trader).buySuccess(ethers.parseUnits("50", 6));
  await buySuccessTx.wait();
  console.log("✅ Tokens SUCCESS comprados");

  // Comprar tokens FAILURE
  const buyFailureTx = await taskMarket.connect(trader).buyFailure(ethers.parseUnits("50", 6));
  await buyFailureTx.wait();
  console.log("✅ Tokens FAILURE comprados");

  // Verificar balances del trader
  const successToken = await taskMarket.successToken();
  const failureToken = await taskMarket.failureToken();
  
  const SuccessTokenContract = new ethers.Contract(successToken, ["function balanceOf(address) view returns (uint256)"], trader);
  const FailureTokenContract = new ethers.Contract(failureToken, ["function balanceOf(address) view returns (uint256)"], trader);
  
  const successBalance = await SuccessTokenContract.balanceOf(trader.address);
  const failureBalance = await FailureTokenContract.balanceOf(trader.address);
  
  console.log(`🎫 Tokens SUCCESS del trader: ${ethers.formatUnits(successBalance, 18)}`);
  console.log(`🎫 Tokens FAILURE del trader: ${ethers.formatUnits(failureBalance, 18)}`);

  console.log("\n🎯 RESULTADO:");
  console.log("=============");
  if (stateAfterAccept === 1 && Number(successBalance) > 0 && Number(failureBalance) > 0) {
    console.log("✅ ÉXITO: El trading funciona correctamente en estado WorkInProgress");
    console.log("✅ Los botones de trading deberían aparecer en el frontend");
  } else {
    console.log("❌ FALLO: Hay un problema con el trading en WorkInProgress");
  }

  console.log("\n🌐 FRONTEND READY!");
  console.log("==================");
  console.log("🔗 URL: http://localhost:3000");
  console.log("📊 Verifica en el frontend:");
  console.log("   - El mercado aparece en estado 'En Progreso'");
  console.log("   - Los botones de trading están disponibles");
  console.log("   - Se pueden comprar tokens SUCCESS y FAILURE");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
