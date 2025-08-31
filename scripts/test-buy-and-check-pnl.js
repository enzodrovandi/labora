const { ethers } = require("hardhat");

async function main() {
  console.log("🔄 PRUEBA: COMPRAR TOKENS Y VERIFICAR P&L");
  console.log("==========================================");

  // Obtener cuentas
  const [deployer, client, freelancer, resolver, trader1, trader2] = await ethers.getSigners();
  
  console.log("📝 Cuenta de prueba:");
  console.log(`- Trader: ${trader1.address}`);

  // Obtener contratos
  const MarketFactory = await ethers.getContractFactory("MarketFactory");
  const TestERC20 = await ethers.getContractFactory("TestERC20");
  
  // Obtener direcciones de contratos desplegados
  const marketFactoryAddress = "0x95401dc811bb5740090279Ba06cfA8fcF6113778";
  const testTokenAddress = "0x70e0bA845a1A0F2DA3359C97E0285013525FFC49";
  
  const marketFactory = MarketFactory.attach(marketFactoryAddress);
  const testToken = TestERC20.attach(testTokenAddress);

  // Obtener el último mercado
  const marketCount = await marketFactory.marketCount();
  const lastMarketIndex = Number(marketCount) - 1;
  const marketInfo = await marketFactory.getMarketInfo(lastMarketIndex);
  const TaskMarket = await ethers.getContractFactory("TaskMarket");
  const taskMarket = TaskMarket.attach(marketInfo.marketAddress);
  
  console.log(`\n🎯 MERCADO SELECCIONADO:`);
  console.log(`- Dirección: ${marketInfo.marketAddress}`);
  console.log(`- Descripción: ${marketInfo.description}`);

  // Verificar estado y si está fondeado
  const state = await taskMarket.currentState();
  const contractBalance = await testToken.balanceOf(marketInfo.marketAddress);
  const rewardAmount = marketInfo.rewardAmount;
  const isFunded = contractBalance >= rewardAmount;
  
  console.log(`- Estado: ${state} (${state === 0 ? 'Open' : state === 1 ? 'WorkInProgress' : state === 2 ? 'Submitted' : state === 3 ? 'Resolved' : 'Unknown'})`);
  console.log(`- ¿Está fondeado?: ${isFunded ? 'SÍ' : 'NO'}`);

  if (!isFunded) {
    console.log("❌ El mercado no está fondeado. No se puede hacer trading.");
    return;
  }

  if (Number(state) !== 0 && Number(state) !== 1) {
    console.log("❌ El mercado no está en estado de trading (debe ser Open o WorkInProgress).");
    return;
  }

  // Verificar balance del trader
  const traderBalance = await testToken.balanceOf(trader1.address);
  console.log(`\n💰 BALANCE DEL TRADER:`);
  console.log(`- Balance actual: ${ethers.formatUnits(traderBalance, 6)} TUSDC`);

  if (traderBalance < ethers.parseUnits("50", 6)) {
    console.log("❌ El trader no tiene suficientes tokens para comprar.");
    return;
  }

  // Hacer una compra de prueba
  console.log(`\n🔄 HACIENDO COMPRA DE PRUEBA:`);
  console.log("=============================");
  
  const buyAmount = ethers.parseUnits("50", 6);
  
  // Aprobar tokens
  console.log("1. Aprobando tokens...");
  const approveTx = await testToken.connect(trader1).approve(marketInfo.marketAddress, buyAmount);
  await approveTx.wait();
  console.log("✅ Tokens aprobados");

  // Comprar SUCCESS
  console.log("2. Comprando tokens SUCCESS...");
  const buySuccessTx = await taskMarket.connect(trader1).buySuccess(buyAmount);
  await buySuccessTx.wait();
  console.log("✅ Compra exitosa");

  // Verificar posiciones después de la compra
  console.log(`\n📊 VERIFICANDO POSICIONES DESPUÉS DE LA COMPRA:`);
  console.log("===============================================");
  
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

  const successBalance = await SuccessTokenContract.balanceOf(trader1.address);
  const failureBalance = await FailureTokenContract.balanceOf(trader1.address);
  
  console.log(`- SUCCESS: ${ethers.formatUnits(successBalance, 18)} tokens`);
  console.log(`- FAILURE: ${ethers.formatUnits(failureBalance, 18)} tokens`);
  console.log(`- ¿Tiene posiciones?: ${Number(ethers.formatUnits(successBalance, 18)) > 0 || Number(ethers.formatUnits(failureBalance, 18)) > 0 ? 'SÍ' : 'NO'}`);

  // Verificar precios actuales
  const successPrice = await taskMarket.getSuccessPrice();
  const failurePrice = await taskMarket.getFailurePrice();
  
  console.log(`\n💰 PRECIOS ACTUALES:`);
  console.log(`- SUCCESS: ${successPrice}%`);
  console.log(`- FAILURE: ${failurePrice}%`);

  // Calcular P&L como lo hace el frontend
  console.log(`\n🧮 CÁLCULO DE P&L:`);
  console.log("==================");
  
  let successPotentialValue = "0";
  let failurePotentialValue = "0";
  
  if (Number(ethers.formatUnits(successBalance, 18)) > 0) {
    const sellPrice = await taskMarket.calculateTokenSellPrice(successBalance, true);
    successPotentialValue = ethers.formatUnits(sellPrice, 6);
  }
  
  if (Number(ethers.formatUnits(failureBalance, 18)) > 0) {
    const sellPrice = await taskMarket.calculateTokenSellPrice(failureBalance, false);
    failurePotentialValue = ethers.formatUnits(sellPrice, 6);
  }
  
  const successValue = Number(successPotentialValue);
  const failureValue = Number(failurePotentialValue);
  const currentValue = (successValue + failureValue).toFixed(2);
  
  const avgSuccessPrice = 50;
  const avgFailurePrice = 50;
  const successCost = (Number(ethers.formatUnits(successBalance, 18)) * avgSuccessPrice) / 100;
  const failureCost = (Number(ethers.formatUnits(failureBalance, 18)) * avgFailurePrice) / 100;
  const totalInvested = (successCost + failureCost).toFixed(2);
  
  const pnlValue = Number(currentValue) - Number(totalInvested);
  const pnl = pnlValue.toFixed(2);
  const pnlPercentage = Number(totalInvested) > 0 ? ((pnlValue / Number(totalInvested)) * 100).toFixed(1) : "0";
  
  console.log(`- SUCCESS Valor: ${successPotentialValue} TUSDC`);
  console.log(`- FAILURE Valor: ${failurePotentialValue} TUSDC`);
  console.log(`- Valor Actual Total: ${currentValue} TUSDC`);
  console.log(`- Total Invertido: ${totalInvested} TUSDC`);
  console.log(`- P&L: ${pnl} TUSDC (${pnlPercentage}%)`);

  // Verificar condiciones para mostrar P&L
  console.log(`\n📋 CONDICIONES PARA MOSTRAR P&L:`);
  console.log("================================");
  
  const conditions = {
    hasAccount: true,
    correctState: (Number(state) === 0 || Number(state) === 1),
    isFunded: isFunded,
    hasPositions: (Number(ethers.formatUnits(successBalance, 18)) > 0 || Number(ethers.formatUnits(failureBalance, 18)) > 0)
  };

  console.log(`- Tiene cuenta conectada: ${conditions.hasAccount}`);
  console.log(`- Estado correcto (0 o 1): ${conditions.correctState} (estado actual: ${state})`);
  console.log(`- Mercado fondeado: ${conditions.isFunded}`);
  console.log(`- Tiene posiciones: ${conditions.hasPositions}`);

  const shouldShowPnL = conditions.hasAccount && conditions.correctState && conditions.isFunded && conditions.hasPositions;
  console.log(`\n🎯 ¿DEBERÍA MOSTRAR P&L?: ${shouldShowPnL ? 'SÍ' : 'NO'}`);

  if (shouldShowPnL) {
    console.log(`\n✅ ¡PERFECTO! El P&L debería aparecer en el frontend.`);
    console.log(`\n💡 INSTRUCCIONES PARA EL USUARIO:`);
    console.log("1. Ve al frontend y conecta con la cuenta del trader");
    console.log("2. Haz clic en 'Actualizar Mercados' o recarga la página");
    console.log("3. Deberías ver la sección 'Mi Posición Activa' con el P&L");
    console.log("4. Si no aparece, verifica la consola del navegador para errores");
  } else {
    console.log(`\n❌ Hay un problema. Revisa las condiciones que no se cumplen.`);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
