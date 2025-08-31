const { ethers } = require("hardhat");

async function main() {
  console.log("🔍 VERIFICANDO POSICIONES DE LA CUENTA ACTUAL");
  console.log("==============================================");

  // Obtener cuentas
  const [deployer, client, freelancer, resolver, trader1, trader2] = await ethers.getSigners();
  
  // La cuenta que está usando actualmente el usuario (según los logs)
  const currentUserAccount = "0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65"; // Trader1
  
  console.log("📝 Cuenta actual del usuario:");
  console.log(`- Dirección: ${currentUserAccount}`);
  console.log(`- Es Trader1: ${currentUserAccount.toLowerCase() === trader1.address.toLowerCase() ? 'SÍ' : 'NO'}`);

  // Obtener contratos
  const MarketFactory = await ethers.getContractFactory("MarketFactory");
  const TestERC20 = await ethers.getContractFactory("TestERC20");
  
  // Obtener direcciones de contratos desplegados
  const marketFactoryAddress = "0x95401dc811bb5740090279Ba06cfA8fcF6113778";
  const testTokenAddress = "0x70e0bA845a1A0F2DA3359C97E0285013525FFC49";
  
  const marketFactory = MarketFactory.attach(marketFactoryAddress);
  const testToken = TestERC20.attach(testTokenAddress);

  // Obtener el mercado "Prueba del botón de fondear" (ID: 5)
  console.log(`\n🎯 BUSCANDO MERCADO ID: 5`);
  console.log("==========================");
  
  const marketCount = await marketFactory.marketCount();
  console.log(`Total de mercados: ${marketCount}`);
  
  if (marketCount < 6) {
    console.log("❌ No hay suficientes mercados. El mercado ID 5 no existe.");
    return;
  }

  // Obtener el mercado ID 5 (índice 5)
  const marketInfo = await marketFactory.getMarketInfo(5);
  const TaskMarket = await ethers.getContractFactory("TaskMarket");
  const taskMarket = TaskMarket.attach(marketInfo.marketAddress);
  
  console.log(`\n🎯 MERCADO ID: 5:`);
  console.log(`- Dirección: ${marketInfo.marketAddress}`);
  console.log(`- Descripción: ${marketInfo.description}`);

  // Verificar estado del mercado
  const state = await taskMarket.currentState();
  console.log(`- Estado: ${state} (${state === 0 ? 'Open' : state === 1 ? 'WorkInProgress' : state === 2 ? 'Submitted' : state === 3 ? 'Resolved' : 'Unknown'})`);

  // Verificar si está fondeado
  const contractBalance = await testToken.balanceOf(marketInfo.marketAddress);
  const rewardAmount = marketInfo.rewardAmount;
  const isFunded = contractBalance >= rewardAmount;
  console.log(`- Balance del contrato: ${ethers.formatUnits(contractBalance, 6)} TUSDC`);
  console.log(`- ¿Está fondeado?: ${isFunded ? 'SÍ' : 'NO'}`);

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

  // Verificar posiciones de la cuenta actual en este mercado específico
  console.log(`\n🎯 POSICIONES DE LA CUENTA ACTUAL EN MERCADO ID: 5:`);
  console.log("=====================================================");
  
  const currentUserSuccessBalance = await SuccessTokenContract.balanceOf(currentUserAccount);
  const currentUserFailureBalance = await FailureTokenContract.balanceOf(currentUserAccount);
  
  console.log(`- SUCCESS: ${ethers.formatUnits(currentUserSuccessBalance, 18)} tokens`);
  console.log(`- FAILURE: ${ethers.formatUnits(currentUserFailureBalance, 18)} tokens`);
  console.log(`- ¿Tiene posiciones?: ${Number(ethers.formatUnits(currentUserSuccessBalance, 18)) > 0 || Number(ethers.formatUnits(currentUserFailureBalance, 18)) > 0 ? 'SÍ' : 'NO'}`);

  // Verificar precios actuales
  const successPrice = await taskMarket.getSuccessPrice();
  const failurePrice = await taskMarket.getFailurePrice();
  
  console.log(`\n💰 PRECIOS ACTUALES:`);
  console.log(`- SUCCESS: ${successPrice}%`);
  console.log(`- FAILURE: ${failurePrice}%`);

  // Verificar condiciones para mostrar P&L
  console.log(`\n📋 CONDICIONES PARA MOSTRAR P&L:`);
  console.log("==================================");
  
  const conditions = {
    hasAccount: true,
    correctState: (Number(state) === 0 || Number(state) === 1),
    isFunded: isFunded,
    hasPositions: (Number(ethers.formatUnits(currentUserSuccessBalance, 18)) > 0 || Number(ethers.formatUnits(currentUserFailureBalance, 18)) > 0)
  };

  console.log(`- Tiene cuenta conectada: ${conditions.hasAccount}`);
  console.log(`- Estado correcto (0 o 1): ${conditions.correctState} (estado actual: ${state})`);
  console.log(`- Mercado fondeado: ${conditions.isFunded}`);
  console.log(`- Tiene posiciones: ${conditions.hasPositions}`);

  const shouldShowPnL = conditions.hasAccount && conditions.correctState && conditions.isFunded && conditions.hasPositions;
  console.log(`\n🎯 ¿DEBERÍA MOSTRAR P&L?: ${shouldShowPnL ? 'SÍ' : 'NO'}`);

  if (!shouldShowPnL) {
    console.log(`\n❌ RAZÓN POR LA QUE NO SE MUESTRA:`);
    if (!conditions.hasAccount) console.log("- No hay cuenta conectada");
    if (!conditions.correctState) console.log(`- Estado incorrecto: ${state} (debe ser 0 o 1)`);
    if (!conditions.isFunded) console.log("- Mercado no fondeado");
    if (!conditions.hasPositions) console.log("- No tiene posiciones activas en este mercado");
  } else {
    console.log(`\n✅ TODAS LAS CONDICIONES SE CUMPLEN - P&L DEBERÍA APARECER`);
    
    // Calcular P&L como lo hace el frontend
    if (conditions.hasPositions) {
      console.log(`\n💰 CÁLCULO DE P&L:`);
      console.log("==================");
      
      const successBalance = ethers.formatUnits(currentUserSuccessBalance, 18);
      const failureBalance = ethers.formatUnits(currentUserFailureBalance, 18);
      
      let successPotentialValue = "0";
      let failurePotentialValue = "0";
      
      if (Number(successBalance) > 0) {
        const sellPrice = await taskMarket.calculateTokenSellPrice(currentUserSuccessBalance, true);
        successPotentialValue = ethers.formatUnits(sellPrice, 6);
      }
      
      if (Number(failureBalance) > 0) {
        const sellPrice = await taskMarket.calculateTokenSellPrice(currentUserFailureBalance, false);
        failurePotentialValue = ethers.formatUnits(sellPrice, 6);
      }
      
      const successValue = Number(successPotentialValue);
      const failureValue = Number(failurePotentialValue);
      const currentValue = (successValue + failureValue).toFixed(2);
      
      const avgSuccessPrice = 50;
      const avgFailurePrice = 50;
      const successCost = (Number(successBalance) * avgSuccessPrice) / 100;
      const failureCost = (Number(failureBalance) * avgFailurePrice) / 100;
      const totalInvested = (successCost + failureCost).toFixed(2);
      
      const pnlValue = Number(currentValue) - Number(totalInvested);
      const pnl = pnlValue.toFixed(2);
      const pnlPercentage = Number(totalInvested) > 0 ? ((pnlValue / Number(totalInvested)) * 100).toFixed(1) : "0";
      
      console.log(`- SUCCESS Balance: ${successBalance} tokens`);
      console.log(`- SUCCESS Valor: ${successPotentialValue} TUSDC`);
      console.log(`- FAILURE Balance: ${failureBalance} tokens`);
      console.log(`- FAILURE Valor: ${failurePotentialValue} TUSDC`);
      console.log(`- Valor Actual Total: ${currentValue} TUSDC`);
      console.log(`- Total Invertido: ${totalInvested} TUSDC`);
      console.log(`- P&L: ${pnl} TUSDC (${pnlPercentage}%)`);
    }
  }

  console.log(`\n💡 RECOMENDACIONES:`);
  console.log("==================");
  if (!conditions.hasPositions) {
    console.log("1. La cuenta actual no tiene posiciones en este mercado");
    console.log("2. Debe comprar tokens SUCCESS o FAILURE en este mercado para ver P&L");
    console.log("3. O conectarse con la cuenta Trader2 que sí tiene posiciones");
    console.log(`4. Trader2 (${trader2.address}) tiene posiciones en este mercado`);
  }
  if (shouldShowPnL) {
    console.log("✅ Todas las condiciones se cumplen. Si no ves P&L en el frontend:");
    console.log("1. Recarga la página");
    console.log("2. Haz clic en 'Actualizar Mercados'");
    console.log("3. Verifica la consola del navegador para errores");
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
