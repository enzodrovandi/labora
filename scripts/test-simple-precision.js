const { ethers } = require("hardhat");

async function main() {
  console.log("🧪 PRUEBA SIMPLE DE PRECISIÓN DE TOKENS");
  console.log("=======================================");
  
  const [deployer, client, freelancer, resolver, trader] = await ethers.getSigners();
  
  console.log("👤 Trader de prueba:", trader.address);

  // Direcciones de los contratos recién desplegados
  const MARKET_FACTORY = "0x0DCd1Bf9A1b36cE34237eEaFef220932846BCD82";
  const TEST_TOKEN = "0x0B306BF915C4d645ff596e518fAf3F9669b97016";
  const EXAMPLE_MARKET = "0x32467b43BFa67273FC7dDda0999Ee9A12F2AaA08"; // Del deploy

  const testToken = await ethers.getContractAt("TestERC20", TEST_TOKEN);
  const taskMarket = await ethers.getContractAt("TaskMarket", EXAMPLE_MARKET);

  try {
    console.log("\n⚙️ Preparando trader...");
    
    // Dar tokens al trader
    const traderAmount = ethers.parseUnits("2000", 6);
    await testToken.mint(trader.address, traderAmount);
    console.log("✅ Trader recibió 2000 TUSDC");
    
    // Verificar que el mercado está en estado WorkInProgress
    const currentState = await taskMarket.currentState();
    console.log(`🔄 Estado del mercado: ${currentState} (debe ser 1 = WorkInProgress)`);
    
    if (currentState !== 1n) {
      console.log("⚠️ Mercado no está en WorkInProgress, aceptando tarea...");
      await taskMarket.connect(freelancer).acceptTask();
      console.log("✅ Freelancer aceptó la tarea");
    }

    // 📊 PRUEBA DE TRADING CON DIFERENTES CANTIDADES
    console.log("\n📊 PRUEBAS DE TRADING:");
    
    const trades = [
      { amount: "100", type: "SUCCESS", description: "Trade moderado SUCCESS" },
      { amount: "75", type: "FAILURE", description: "Trade menor FAILURE" },
      { amount: "150", type: "SUCCESS", description: "Trade mayor SUCCESS" }
    ];

    let totalInvested = 0;

    for (let i = 0; i < trades.length; i++) {
      const trade = trades[i];
      console.log(`\n🎯 TRADE ${i + 1}/3: ${trade.description}`);
      
      const amount = ethers.parseUnits(trade.amount, 6);
      totalInvested += Number(trade.amount);
      
      // Aprobar tokens
      await testToken.connect(trader).approve(EXAMPLE_MARKET, amount);
      console.log(`   ✅ Aprobado ${trade.amount} TUSDC`);
      
      // Ejecutar trade
      let tradeTx;
      if (trade.type === 'SUCCESS') {
        tradeTx = await taskMarket.connect(trader).buySuccess(amount);
      } else {
        tradeTx = await taskMarket.connect(trader).buyFailure(amount);
      }
      
      await tradeTx.wait();
      console.log(`   ✅ Comprado ${trade.amount} TUSDC en ${trade.type}`);
      
      // Obtener direcciones de tokens
      const successToken = await taskMarket.successToken();
      const failureToken = await taskMarket.failureToken();
      
      const SuccessTokenContract = await ethers.getContractAt("OutcomeToken", successToken);
      const FailureTokenContract = await ethers.getContractAt("OutcomeToken", failureToken);
      
      // Verificar balances (CRUCIAL: usar 6 decimales)
      const successBalance = await SuccessTokenContract.balanceOf(trader.address);
      const failureBalance = await FailureTokenContract.balanceOf(trader.address);
      
      const successTokens = ethers.formatUnits(successBalance, 6); // ¡6 decimales!
      const failureTokens = ethers.formatUnits(failureBalance, 6);  // ¡6 decimales!
      
      console.log(`   💰 SUCCESS tokens: ${successTokens}`);
      console.log(`   💰 FAILURE tokens: ${failureTokens}`);
      
      // Verificar que los tokens no son 0
      const totalTokens = Number(successTokens) + Number(failureTokens);
      if (totalTokens > 0) {
        console.log(`   ✅ TOKENS DETECTADOS: ${totalTokens.toFixed(2)} total`);
      } else {
        console.log(`   ❌ NO SE DETECTARON TOKENS`);
      }
      
      // Mostrar precios del mercado
      const successPrice = await taskMarket.getSuccessPrice();
      const failurePrice = await taskMarket.getFailurePrice();
      console.log(`   📈 Precios: SUCCESS ${successPrice}% | FAILURE ${failurePrice}%`);
    }

    // 🎯 ANÁLISIS FINAL DE POSICIÓN
    console.log("\n🎯 ANÁLISIS FINAL DE POSICIÓN");
    console.log("=============================");
    
    const successToken = await taskMarket.successToken();
    const failureToken = await taskMarket.failureToken();
    
    const SuccessTokenContract = await ethers.getContractAt("OutcomeToken", successToken);
    const FailureTokenContract = await ethers.getContractAt("OutcomeToken", failureToken);
    
    const finalSuccessBalance = await SuccessTokenContract.balanceOf(trader.address);
    const finalFailureBalance = await FailureTokenContract.balanceOf(trader.address);
    
    // USAR 6 DECIMALES CORRECTAMENTE
    const finalSuccessTokens = ethers.formatUnits(finalSuccessBalance, 6);
    const finalFailureTokens = ethers.formatUnits(finalFailureBalance, 6);
    
    console.log(`💰 SUCCESS tokens finales: ${finalSuccessTokens}`);
    console.log(`💰 FAILURE tokens finales: ${finalFailureTokens}`);
    console.log(`🔢 SUCCESS balance RAW: ${finalSuccessBalance.toString()}`);
    console.log(`🔢 FAILURE balance RAW: ${finalFailureBalance.toString()}`);
    
    // Verificar detección del portfolio
    const hasPosition = Number(finalSuccessTokens) > 0 || Number(finalFailureTokens) > 0;
    console.log(`\n🎯 ¿PORTFOLIO DETECTARÍA POSICIÓN?: ${hasPosition ? '✅ SÍ' : '❌ NO'}`);
    
    if (hasPosition) {
      // Calcular valores de venta actuales
      let successValue = 0;
      let failureValue = 0;
      
      if (Number(finalSuccessTokens) > 0) {
        const sellPrice = await taskMarket.calculateTokenSellPrice(finalSuccessBalance, true);
        successValue = Number(ethers.formatUnits(sellPrice, 6));
      }
      
      if (Number(finalFailureTokens) > 0) {
        const sellPrice = await taskMarket.calculateTokenSellPrice(finalFailureBalance, false);
        failureValue = Number(ethers.formatUnits(sellPrice, 6));
      }
      
      const totalValue = successValue + failureValue;
      const pnl = totalValue - totalInvested;
      
      console.log("\n📊 MÉTRICAS DE PORTFOLIO:");
      console.log(`   💸 Total invertido: ${totalInvested} TUSDC`);
      console.log(`   📈 Valor actual: ${totalValue.toFixed(2)} TUSDC`);
      console.log(`   🎯 P&L: ${pnl >= 0 ? '+' : ''}${pnl.toFixed(2)} TUSDC`);
      console.log(`   📊 ROI: ${((pnl/totalInvested)*100).toFixed(1)}%`);
      
      if (Number(finalSuccessTokens) > 0) {
        console.log(`   🟢 SUCCESS: ${finalSuccessTokens} tokens → ${successValue.toFixed(2)} TUSDC`);
      }
      if (Number(finalFailureTokens) > 0) {
        console.log(`   🔴 FAILURE: ${finalFailureTokens} tokens → ${failureValue.toFixed(2)} TUSDC`);
      }
    }

    // 🔧 INFORMACIÓN TÉCNICA
    console.log("\n🔧 INFORMACIÓN TÉCNICA:");
    console.log("=======================");
    
    const successDecimals = await SuccessTokenContract.decimals();
    const failureDecimals = await FailureTokenContract.decimals();
    const tusdcDecimals = await testToken.decimals();
    
    console.log(`📏 OutcomeToken decimals: ${successDecimals} (SUCCESS), ${failureDecimals} (FAILURE)`);
    console.log(`📏 TUSDC decimals: ${tusdcDecimals}`);
    console.log(`✅ ¿Decimales consistentes?: ${successDecimals === tusdcDecimals ? 'SÍ' : 'NO'}`);
    
    console.log(`\n📋 DIRECCIONES PARA FRONTEND:`);
    console.log(`   🏭 Market Factory: ${MARKET_FACTORY}`);
    console.log(`   🎯 Task Market: ${EXAMPLE_MARKET}`);
    console.log(`   💰 Test Token: ${TEST_TOKEN}`);
    console.log(`   👤 Trader con posición: ${trader.address}`);
    console.log(`   🟢 SUCCESS Token: ${successToken}`);
    console.log(`   🔴 FAILURE Token: ${failureToken}`);

    // 📱 ESTRUCTURA PARA FRONTEND
    console.log("\n📱 DATOS PARA FRONTEND CONFIG:");
    console.log("==============================");
    
    const frontendData = {
      addresses: {
        MarketFactory: MARKET_FACTORY,
        TestToken: TEST_TOKEN,
        ExampleMarket: EXAMPLE_MARKET
      },
      testUser: {
        address: trader.address,
        hasPosition: hasPosition
      },
      position: {
        successTokens: finalSuccessTokens,
        failureTokens: finalFailureTokens,
        totalInvested: totalInvested.toString(),
        currentValue: hasPosition ? (successValue + failureValue).toFixed(2) : "0"
      },
      verification: {
        decimalsMatch: successDecimals === tusdcDecimals,
        tokensDetected: hasPosition,
        readyForPortfolio: hasPosition && successDecimals === tusdcDecimals
      }
    };
    
    console.log(JSON.stringify(frontendData, null, 2));

    console.log("\n🎉 ¡PRUEBA COMPLETADA!");
    console.log("======================");
    
    if (hasPosition && successDecimals === tusdcDecimals) {
      console.log("✅ Los tokens se detectan correctamente");
      console.log("✅ Los decimales son consistentes");
      console.log("✅ El portfolio está listo para implementar");
      console.log("\n🎯 PRÓXIMO PASO: Actualizar el frontend con estas direcciones");
    } else {
      console.log("❌ Hay problemas que resolver:");
      if (!hasPosition) console.log("   - No se detectaron tokens");
      if (successDecimals !== tusdcDecimals) console.log("   - Decimales inconsistentes");
    }

  } catch (error) {
    console.error("❌ Error en las pruebas:", error);
  }
}

if (require.main === module) {
  main()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}

module.exports = main;
