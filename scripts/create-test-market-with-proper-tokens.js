const { ethers } = require("hardhat");

// Direcciones de los contratos ya desplegados
const ADDRESSES = {
  MarketFactory: "0x0DCd1Bf9A1b36cE34237eEaFef220932846BCD82",
  TestToken: "0x0B306BF915C4d645ff596e518fAf3F9669b97016"
};

async function main() {
  console.log("🎯 CREANDO MERCADO DE PRUEBA CON TOKENS NORMALIZADOS");
  console.log("===================================================");
  
  const [deployer, client, freelancer, resolver, trader1, trader2] = await ethers.getSigners();
  
  console.log("👥 Participantes:");
  console.log(`   - Cliente: ${client.address}`);
  console.log(`   - Freelancer: ${freelancer.address}`);
  console.log(`   - Trader1: ${trader1.address}`);
  console.log(`   - Trader2: ${trader2.address}`);

  const marketFactory = await ethers.getContractAt("MarketFactory", ADDRESSES.MarketFactory);
  const testToken = await ethers.getContractAt("TestERC20", ADDRESSES.TestToken);

  try {
    // 1. Dar tokens a todos
    console.log("\n💰 Distribuyendo tokens...");
    const amount = ethers.parseUnits("10000", 6);
    
    await testToken.mint(client.address, amount);
    await testToken.mint(trader1.address, amount);
    await testToken.mint(trader2.address, amount);
    
    console.log("✅ Tokens distribuidos");

    // 2. Crear mercado con menor recompensa para mejorar ratios
    console.log("\n📦 Creando mercado optimizado...");
    const rewardAmount = ethers.parseUnits("500", 6); // Menor recompensa = mejores ratios
    
    const tx = await marketFactory.connect(client).createMarket(
      "💎 MERCADO OPTIMIZADO - Tokens Normalizados 1:1",
      "Sistema con tokens que se comportan como stablecoins",
      "Portfolio funcional con detección correcta",
      resolver.address,
      ADDRESSES.TestToken,
      rewardAmount
    );
    
    const receipt = await tx.wait();
    
    // Encontrar el mercado creado
    let marketAddress;
    let marketId;
    
    for (const log of receipt.logs) {
      try {
        const parsedLog = marketFactory.interface.parseLog(log);
        if (parsedLog.name === "MarketCreated") {
          marketId = parsedLog.args[0];
          marketAddress = parsedLog.args[1];
          break;
        }
      } catch (error) {
        continue;
      }
    }

    if (!marketAddress) {
      const marketCount = await marketFactory.marketCount();
      marketId = marketCount - 1n;
      const marketInfo = await marketFactory.getMarketInfo(marketId);
      marketAddress = marketInfo.marketAddress;
    }

    console.log(`✅ Mercado creado: ${marketAddress}`);
    console.log(`📊 Market ID: ${marketId.toString()}`);

    const taskMarket = await ethers.getContractAt("TaskMarket", marketAddress);

    // 3. Fondear mercado
    console.log("\n💸 Fondeando mercado...");
    await testToken.connect(client).approve(marketAddress, rewardAmount);
    await taskMarket.connect(client).fundMarket();
    console.log("✅ Mercado fondeado");

    // 4. Freelancer acepta
    console.log("\n👷 Freelancer acepta tarea...");
    await taskMarket.connect(freelancer).acceptTask();
    console.log("✅ Tarea aceptada");

    // 5. Prueba de trading estratégico
    console.log("\n📊 PRUEBAS DE TRADING ESTRATÉGICO:");
    console.log("==================================");

    const trades = [
      { trader: trader1, amount: "50", type: "SUCCESS", description: "Trade inicial SUCCESS" },
      { trader: trader2, amount: "30", type: "FAILURE", description: "Trade inicial FAILURE" },
      { trader: trader1, amount: "75", type: "SUCCESS", description: "Aumentar posición SUCCESS" },
      { trader: trader2, amount: "45", type: "FAILURE", description: "Aumentar posición FAILURE" },
    ];

    let totalVolume = 0;

    for (let i = 0; i < trades.length; i++) {
      const trade = trades[i];
      console.log(`\n🎯 TRADE ${i + 1}/4: ${trade.description}`);
      
      const amount = ethers.parseUnits(trade.amount, 6);
      totalVolume += Number(trade.amount);
      
      // Aprobar y ejecutar
      await testToken.connect(trade.trader).approve(marketAddress, amount);
      
      if (trade.type === 'SUCCESS') {
        await taskMarket.connect(trade.trader).buySuccess(amount);
      } else {
        await taskMarket.connect(trade.trader).buyFailure(amount);
      }
      
      console.log(`   ✅ ${trade.trader.address.slice(0, 8)}... compró ${trade.amount} TUSDC en ${trade.type}`);
      
      // Verificar tokens recibidos
      const successToken = await taskMarket.successToken();
      const failureToken = await taskMarket.failureToken();
      
      const SuccessTokenContract = await ethers.getContractAt("OutcomeToken", successToken);
      const FailureTokenContract = await ethers.getContractAt("OutcomeToken", failureToken);
      
      const successBalance = await SuccessTokenContract.balanceOf(trade.trader.address);
      const failureBalance = await FailureTokenContract.balanceOf(trade.trader.address);
      
      const successTokens = ethers.formatUnits(successBalance, 6);
      const failureTokens = ethers.formatUnits(failureBalance, 6);
      
      console.log(`   💰 SUCCESS: ${successTokens}, FAILURE: ${failureTokens}`);
      
      // Verificar que los tokens son detectables
      const totalTokens = Number(successTokens) + Number(failureTokens);
      if (totalTokens > 0.001) { // Threshold razonable
        console.log(`   ✅ TOKENS DETECTABLES: ${totalTokens.toFixed(3)} total`);
      } else {
        console.log(`   ⚠️  Tokens muy pequeños: ${totalTokens.toFixed(10)}`);
      }
      
      // Precios del mercado
      const successPrice = await taskMarket.getSuccessPrice();
      const failurePrice = await taskMarket.getFailurePrice();
      console.log(`   📈 Precios: SUCCESS ${successPrice}% | FAILURE ${failurePrice}%`);
    }

    // 6. Análisis detallado por trader
    console.log("\n🎯 ANÁLISIS POR TRADER:");
    console.log("========================");
    
    const successToken = await taskMarket.successToken();
    const failureToken = await taskMarket.failureToken();
    
    const SuccessTokenContract = await ethers.getContractAt("OutcomeToken", successToken);
    const FailureTokenContract = await ethers.getContractAt("OutcomeToken", failureToken);

    for (const trader of [trader1, trader2]) {
      console.log(`\n👤 TRADER: ${trader.address}`);
      
      const successBalance = await SuccessTokenContract.balanceOf(trader.address);
      const failureBalance = await FailureTokenContract.balanceOf(trader.address);
      
      const successTokens = ethers.formatUnits(successBalance, 6);
      const failureTokens = ethers.formatUnits(failureBalance, 6);
      
      console.log(`   💰 SUCCESS tokens: ${successTokens}`);
      console.log(`   💰 FAILURE tokens: ${failureTokens}`);
      console.log(`   🔢 SUCCESS RAW: ${successBalance.toString()}`);
      console.log(`   🔢 FAILURE RAW: ${failureBalance.toString()}`);
      
      const hasPosition = Number(successTokens) > 0 || Number(failureTokens) > 0;
      console.log(`   🎯 Portfolio detectaría: ${hasPosition ? '✅ SÍ' : '❌ NO'}`);
      
      if (hasPosition) {
        // Calcular valor actual
        let successValue = 0;
        let failureValue = 0;
        
        if (Number(successTokens) > 0) {
          const sellPrice = await taskMarket.calculateTokenSellPrice(successBalance, true);
          successValue = Number(ethers.formatUnits(sellPrice, 6));
        }
        
        if (Number(failureTokens) > 0) {
          const sellPrice = await taskMarket.calculateTokenSellPrice(failureBalance, false);
          failureValue = Number(ethers.formatUnits(sellPrice, 6));
        }
        
        const totalValue = successValue + failureValue;
        console.log(`   📈 Valor actual: ${totalValue.toFixed(2)} TUSDC`);
      }
    }

    // 7. Información para el frontend
    console.log("\n🌐 INFORMACIÓN PARA FRONTEND:");
    console.log("=============================");
    console.log(`📊 Market ID: ${marketId.toString()}`);
    console.log(`🏠 Market Address: ${marketAddress}`);
    console.log(`🟢 SUCCESS Token: ${await taskMarket.successToken()}`);
    console.log(`🔴 FAILURE Token: ${await taskMarket.failureToken()}`);
    console.log(`💰 TUSDC: ${ADDRESSES.TestToken}`);
    console.log(`📈 Volumen total: ${totalVolume} TUSDC`);
    
    console.log("\n👥 CUENTAS PARA PROBAR:");
    console.log(`   👤 Trader1 (SUCCESS): ${trader1.address}`);
    console.log(`   👤 Trader2 (FAILURE): ${trader2.address}`);
    console.log(`   👤 Cliente: ${client.address}`);
    console.log(`   👤 Freelancer: ${freelancer.address}`);

    console.log("\n📱 CONFIG FRONTEND:");
    const frontendConfig = {
      marketId: marketId.toString(),
      marketAddress: marketAddress,
      addresses: {
        MarketFactory: ADDRESSES.MarketFactory,
        TestToken: ADDRESSES.TestToken
      },
      testUsers: {
        trader1: trader1.address,
        trader2: trader2.address,
        client: client.address,
        freelancer: freelancer.address
      },
      stats: {
        totalVolume: totalVolume,
        rewardAmount: "500",
        tradesExecuted: 4
      }
    };
    
    console.log(JSON.stringify(frontendConfig, null, 2));

    console.log("\n🎉 ¡MERCADO OPTIMIZADO CREADO!");
    console.log("=============================");
    console.log("✅ Trading completado");
    console.log("✅ Tokens detectables generados");
    console.log("✅ Portfolio listo para testear");
    console.log("\n🎯 SIGUIENTE PASO: Conectar el frontend y probar el portfolio");

  } catch (error) {
    console.error("❌ Error:", error);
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
