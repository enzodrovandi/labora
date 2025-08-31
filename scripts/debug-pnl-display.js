const { ethers } = require("hardhat");

async function main() {
  console.log("🔍 DIAGNÓSTICO DE P&L - POR QUÉ NO APARECE");
  console.log("=============================================");

  // Obtener cuentas
  const [deployer, client, freelancer, resolver, trader1, trader2] = await ethers.getSigners();
  
  console.log("📝 Cuentas:");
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

  // Obtener el último mercado creado
  const marketCount = await marketFactory.marketCount();
  console.log(`\n📊 TOTAL DE MERCADOS: ${marketCount}`);
  
  if (marketCount === 0) {
    console.log("❌ No hay mercados creados");
    return;
  }

  // Verificar el último mercado
  const lastMarketIndex = Number(marketCount) - 1;
  const marketInfo = await marketFactory.getMarketInfo(lastMarketIndex);
  const TaskMarket = await ethers.getContractFactory("TaskMarket");
  const taskMarket = TaskMarket.attach(marketInfo.marketAddress);
  
  console.log(`\n🎯 ÚLTIMO MERCADO:`);
  console.log(`- Dirección: ${marketInfo.marketAddress}`);
  console.log(`- Descripción: ${marketInfo.description}`);
  console.log(`- Recompensa: ${ethers.formatUnits(marketInfo.rewardAmount, 6)} TUSDC`);

  // Verificar estado del mercado
  const state = await taskMarket.currentState();
  console.log(`- Estado: ${state} (${state === 0 ? 'Open' : state === 1 ? 'WorkInProgress' : state === 2 ? 'Submitted' : state === 3 ? 'Resolved' : 'Unknown'})`);

  // Verificar si está fondeado
  const contractBalance = await testToken.balanceOf(marketInfo.marketAddress);
  const rewardAmount = marketInfo.rewardAmount;
  const isFunded = contractBalance >= rewardAmount;
  console.log(`- Balance del contrato: ${ethers.formatUnits(contractBalance, 6)} TUSDC`);
  console.log(`- ¿Está fondeado?: ${isFunded ? 'SÍ' : 'NO'}`);

  // Verificar freelancer asignado
  const marketFreelancer = await taskMarket.freelancer();
  console.log(`- Freelancer: ${marketFreelancer}`);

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

  console.log(`\n🎯 VERIFICANDO POSICIONES DE TRADERS:`);
  console.log("=====================================");

  // Verificar balances de ambos traders
  const trader1SuccessBalance = await SuccessTokenContract.balanceOf(trader1.address);
  const trader1FailureBalance = await FailureTokenContract.balanceOf(trader1.address);
  const trader2SuccessBalance = await SuccessTokenContract.balanceOf(trader2.address);
  const trader2FailureBalance = await FailureTokenContract.balanceOf(trader2.address);

  console.log(`\n📈 TRADER1 (${trader1.address}):`);
  console.log(`- SUCCESS: ${ethers.formatUnits(trader1SuccessBalance, 18)} tokens`);
  console.log(`- FAILURE: ${ethers.formatUnits(trader2FailureBalance, 18)} tokens`);
  console.log(`- Tiene posiciones: ${Number(ethers.formatUnits(trader1SuccessBalance, 18)) > 0 || Number(ethers.formatUnits(trader1FailureBalance, 18)) > 0 ? 'SÍ' : 'NO'}`);

  console.log(`\n📉 TRADER2 (${trader2.address}):`);
  console.log(`- SUCCESS: ${ethers.formatUnits(trader2SuccessBalance, 18)} tokens`);
  console.log(`- FAILURE: ${ethers.formatUnits(trader2FailureBalance, 18)} tokens`);
  console.log(`- Tiene posiciones: ${Number(ethers.formatUnits(trader2SuccessBalance, 18)) > 0 || Number(ethers.formatUnits(trader2FailureBalance, 18)) > 0 ? 'SÍ' : 'NO'}`);

  // Verificar precios actuales
  const successPrice = await taskMarket.getSuccessPrice();
  const failurePrice = await taskMarket.getFailurePrice();
  
  console.log(`\n💰 PRECIOS ACTUALES:`);
  console.log(`- SUCCESS: ${successPrice}%`);
  console.log(`- FAILURE: ${failurePrice}%`);

  // Simular el cálculo del frontend
  console.log(`\n🧮 SIMULANDO CÁLCULO DEL FRONTEND:`);
  console.log("===================================");

  // Condiciones para mostrar P&L (según el código del frontend)
  const conditions = {
    hasAccount: true,
    correctState: (Number(state) === 0 || Number(state) === 1),
    isFunded: isFunded,
    hasPositions: false
  };

  // Verificar si trader1 debería ver P&L
  const trader1HasPositions = Number(ethers.formatUnits(trader1SuccessBalance, 18)) > 0 || Number(ethers.formatUnits(trader1FailureBalance, 18)) > 0;
  conditions.hasPositions = trader1HasPositions;

  console.log(`\n📋 CONDICIONES PARA MOSTRAR P&L:`);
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
    if (!conditions.hasPositions) console.log("- No tiene posiciones activas");
  } else {
    console.log(`\n✅ TODAS LAS CONDICIONES SE CUMPLEN - P&L DEBERÍA APARECER`);
    
    // Calcular P&L como lo hace el frontend
    if (trader1HasPositions) {
      console.log(`\n💰 CÁLCULO DE P&L PARA TRADER1:`);
      
      const successBalance = ethers.formatUnits(trader1SuccessBalance, 18);
      const failureBalance = ethers.formatUnits(trader1FailureBalance, 18);
      
      let successPotentialValue = "0";
      let failurePotentialValue = "0";
      
      if (Number(successBalance) > 0) {
        const sellPrice = await taskMarket.calculateTokenSellPrice(ethers.parseUnits(successBalance, 18), true);
        successPotentialValue = ethers.formatUnits(sellPrice, 6);
      }
      
      if (Number(failureBalance) > 0) {
        const sellPrice = await taskMarket.calculateTokenSellPrice(ethers.parseUnits(failureBalance, 18), false);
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
  if (!conditions.correctState) {
    console.log("1. El mercado debe estar en estado 'Open' (0) o 'WorkInProgress' (1)");
  }
  if (!conditions.isFunded) {
    console.log("2. El mercado debe estar fondeado");
  }
  if (!conditions.hasPositions) {
    console.log("3. Debes comprar tokens SUCCESS o FAILURE para ver P&L");
  }
  if (shouldShowPnL) {
    console.log("✅ Todas las condiciones se cumplen. Si no ves P&L en el frontend, recarga la página o verifica la consola del navegador.");
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
