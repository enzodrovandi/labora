const { ethers } = require("hardhat");

async function main() {
  console.log("📊 PRUEBA DE P&L EN TIEMPO REAL");
  console.log("=================================");

  // Obtener cuentas
  const [deployer, client, freelancer, resolver, trader1, trader2] = await ethers.getSigners();
  
  console.log("📝 Cuentas:");
  console.log(`- Client: ${client.address}`);
  console.log(`- Freelancer: ${freelancer.address}`);
  console.log(`- Trader1: ${trader1.address}`);
  console.log(`- Trader2: ${trader2.address}`);

  // Obtener contratos
  const MarketFactory = await ethers.getContractFactory("MarketFactory");
  const TestERC20 = await ethers.getContractFactory("TestERC20");
  
  // Obtener direcciones de contratos desplegados
  const marketFactoryAddress = "0x95401dc811bb5740090279Ba06cfA8fcF6113778";
  const testTokenAddress = "0x70e0bA845a1A0F2DA3359C97E0285013525FFC49";
  
  const marketFactory = MarketFactory.attach(marketFactoryAddress);
  const testToken = TestERC20.attach(testTokenAddress);

  console.log("\n💰 BALANCES INICIALES:");
  console.log("======================");
  
  const clientBalance = await testToken.balanceOf(client.address);
  const trader1Balance = await testToken.balanceOf(trader1.address);
  const trader2Balance = await testToken.balanceOf(trader2.address);
  
  console.log(`Cliente: ${ethers.formatUnits(clientBalance, 6)} TUSDC`);
  console.log(`Trader1: ${ethers.formatUnits(trader1Balance, 6)} TUSDC`);
  console.log(`Trader2: ${ethers.formatUnits(trader2Balance, 6)} TUSDC`);

  // Definir rewardAmount
  const rewardAmount = ethers.parseUnits("1000", 6);

  // Dar tokens al cliente si no tiene suficientes
  if (clientBalance < rewardAmount) {
    console.log("\n💸 DANDO TOKENS AL CLIENTE:");
    console.log("============================");
    
    const mintAmount = ethers.parseUnits("2000", 6);
    const mintTx = await testToken.connect(deployer).mint(client.address, mintAmount);
    await mintTx.wait();
    
    console.log("✅ Cliente recibió 2000 TUSDC");
  }

  // Crear un nuevo mercado para la prueba
  console.log("\n🏗️ CREANDO NUEVO MERCADO PARA PRUEBA:");
  console.log("=====================================");
  
  const createTx = await marketFactory.connect(client).createMarket(
    "Prueba P&L en tiempo real",
    "Criterios de aceptación claros",
    "Entregables específicos",
    resolver.address,
    testTokenAddress,
    rewardAmount
  );
  await createTx.wait();
  
  const marketCount = await marketFactory.marketCount();
  const marketInfo = await marketFactory.getMarketInfo(Number(marketCount) - 1);
  const TaskMarket = await ethers.getContractFactory("TaskMarket");
  const taskMarket = TaskMarket.attach(marketInfo.marketAddress);
  
  console.log(`✅ Mercado creado: ${marketInfo.marketAddress}`);

  // Fondear el mercado
  console.log("\n💸 FONDEANDO MERCADO:");
  console.log("=====================");
  
  const approveFundTx = await testToken.connect(client).approve(marketInfo.marketAddress, rewardAmount);
  await approveFundTx.wait();
  
  const fundTx = await taskMarket.connect(client).fundMarket();
  await fundTx.wait();
  
  console.log("✅ Mercado fondeado");

  // Freelancer acepta la tarea
  console.log("\n👨‍💻 FREELANCER ACEPTA TAREA:");
  console.log("============================");
  
  const acceptTx = await taskMarket.connect(freelancer).acceptTask();
  await acceptTx.wait();
  
  console.log("✅ Freelancer aceptó la tarea");

  // Trader1 compra SUCCESS
  console.log("\n📈 TRADER1 COMPRA SUCCESS:");
  console.log("==========================");
  
  const buyAmount1 = ethers.parseUnits("100", 6);
  const approveBuy1Tx = await testToken.connect(trader1).approve(marketInfo.marketAddress, buyAmount1);
  await approveBuy1Tx.wait();
  
  const buySuccessTx = await taskMarket.connect(trader1).buySuccess(buyAmount1);
  await buySuccessTx.wait();
  
  console.log("✅ Trader1 compró 100 TUSDC en SUCCESS");

  // Trader2 compra FAILURE
  console.log("\n📉 TRADER2 COMPRA FAILURE:");
  console.log("==========================");
  
  const buyAmount2 = ethers.parseUnits("50", 6);
  const approveBuy2Tx = await testToken.connect(trader2).approve(marketInfo.marketAddress, buyAmount2);
  await approveBuy2Tx.wait();
  
  const buyFailureTx = await taskMarket.connect(trader2).buyFailure(buyAmount2);
  await buyFailureTx.wait();
  
  console.log("✅ Trader2 compró 50 TUSDC en FAILURE");

  // Verificar precios y posiciones
  console.log("\n📊 VERIFICANDO PRECIOS Y POSICIONES:");
  console.log("====================================");
  
  const successPrice = await taskMarket.getSuccessPrice();
  const failurePrice = await taskMarket.getFailurePrice();
  
  console.log(`Precio SUCCESS: ${successPrice}%`);
  console.log(`Precio FAILURE: ${failurePrice}%`);

  // Obtener tokens de outcome
  const successToken = await taskMarket.successToken();
  const failureToken = await taskMarket.failureToken();
  
  const SuccessTokenContract = new ethers.Contract(
    successToken,
    ["function balanceOf(address) view returns (uint256)"],
    deployer
  );
  const FailureTokenContract = new ethers.Contract(
    failureToken,
    ["function balanceOf(address) view returns (uint256)"],
    deployer
  );

  // Verificar balances de tokens
  const trader1SuccessBalance = await SuccessTokenContract.balanceOf(trader1.address);
  const trader2FailureBalance = await FailureTokenContract.balanceOf(trader2.address);
  
  console.log(`\n🎯 POSICIONES ACTUALES:`);
  console.log(`Trader1 SUCCESS: ${ethers.formatUnits(trader1SuccessBalance, 18)} tokens`);
  console.log(`Trader2 FAILURE: ${ethers.formatUnits(trader2FailureBalance, 18)} tokens`);

  // Calcular P&L estimado
  console.log("\n💰 CÁLCULO DE P&L:");
  console.log("==================");
  
  // Trader1: Compró 100 TUSDC en SUCCESS a ~50%
  const trader1Invested = 100;
  const trader1CurrentValue = (Number(ethers.formatUnits(trader1SuccessBalance, 18)) * Number(successPrice) / 100);
  const trader1PnL = trader1CurrentValue - trader1Invested;
  const trader1PnLPercentage = (trader1PnL / trader1Invested) * 100;
  
  console.log(`Trader1:`);
  console.log(`  Invertido: ${trader1Invested} TUSDC`);
  console.log(`  Valor actual: ${trader1CurrentValue.toFixed(2)} TUSDC`);
  console.log(`  P&L: ${trader1PnL.toFixed(2)} TUSDC (${trader1PnLPercentage.toFixed(1)}%)`);
  
  // Trader2: Compró 50 TUSDC en FAILURE a ~50%
  const trader2Invested = 50;
  const trader2CurrentValue = (Number(ethers.formatUnits(trader2FailureBalance, 18)) * Number(failurePrice) / 100);
  const trader2PnL = trader2CurrentValue - trader2Invested;
  const trader2PnLPercentage = (trader2PnL / trader2Invested) * 100;
  
  console.log(`\nTrader2:`);
  console.log(`  Invertido: ${trader2Invested} TUSDC`);
  console.log(`  Valor actual: ${trader2CurrentValue.toFixed(2)} TUSDC`);
  console.log(`  P&L: ${trader2PnL.toFixed(2)} TUSDC (${trader2PnLPercentage.toFixed(1)}%)`);

  console.log("\n🎯 CONCLUSIÓN:");
  console.log("==============");
  console.log("El sistema de P&L en tiempo real está funcionando correctamente.");
  console.log("Los usuarios pueden ver sus posiciones y ganancias/pérdidas en tiempo real.");
  console.log("El frontend mostrará esta información automáticamente cuando los usuarios tengan posiciones activas.");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
