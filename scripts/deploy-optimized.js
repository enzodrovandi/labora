const { ethers } = require("hardhat");

async function main() {
  console.log("🚀 DESPLEGANDO SISTEMA LABORA OPTIMIZADO");
  console.log("=======================================");
  
  const [deployer, client, freelancer, resolver, trader1, trader2] = await ethers.getSigners();
  
  console.log("📝 Desplegando con la cuenta:", deployer.address);
  console.log("💰 Balance:", ethers.formatEther(await deployer.provider.getBalance(deployer.address)));

  try {
    // 1. Desplegar MarketFactory
    console.log("\n📦 Desplegando MarketFactory...");
    const MarketFactory = await ethers.getContractFactory("MarketFactory");
    const marketFactory = await MarketFactory.deploy(
      deployer.address,    // owner
      deployer.address,    // feeRecipient
      250                  // 2.5% platform fee
    );
    await marketFactory.waitForDeployment();
    const marketFactoryAddress = await marketFactory.getAddress();
    console.log("✅ MarketFactory desplegado en:", marketFactoryAddress);

    // 2. Desplegar TestToken
    console.log("\n💰 Desplegando TestToken...");
    const TestERC20 = await ethers.getContractFactory("TestERC20");
    const testToken = await TestERC20.deploy("Test USDC", "TUSDC", 6);
    await testToken.waitForDeployment();
    const testTokenAddress = await testToken.getAddress();
    console.log("✅ TestToken desplegado en:", testTokenAddress);

    // 3. Configurar sistema
    console.log("\n⚙️ Configurando sistema...");
    
    // Aprobar resolver
    await marketFactory.setResolverApproval(resolver.address, true);
    console.log("✅ Resolver aprobado");
    
    // Soportar token
    await marketFactory.setTokenSupport(testTokenAddress, true);
    console.log("✅ Token soportado");

    // 4. Distribuir tokens de prueba
    console.log("\n💸 Distribuyendo tokens de prueba...");
    const mintAmount = ethers.parseUnits("10000", 6);
    
    await testToken.mint(client.address, mintAmount);
    await testToken.mint(trader1.address, mintAmount);
    await testToken.mint(trader2.address, mintAmount);
    
    console.log("✅ Tokens distribuidos a participantes");

    // 5. Crear mercado de prueba optimizado
    console.log("\n🎯 Creando mercado de prueba optimizado...");
    const rewardAmount = ethers.parseUnits("1000", 6); // 1000 TUSDC
    
    const createTx = await marketFactory.connect(client).createMarket(
      "🚀 MERCADO OPTIMIZADO - Portfolio Testing",
      "Sistema con tokens normalizados y AMM eficiente",
      "Portfolio funcional con detección perfecta de posiciones",
      resolver.address,
      testTokenAddress,
      rewardAmount
    );
    
    const createReceipt = await createTx.wait();
    
    // Encontrar la dirección del mercado
    let marketAddress;
    let marketId;
    
    for (const log of createReceipt.logs) {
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

    console.log("✅ Mercado creado:", marketAddress);
    console.log("📊 Market ID:", marketId.toString());

    // 6. Configurar mercado
    console.log("\n⚙️ Configurando mercado...");
    const taskMarket = await ethers.getContractAt("TaskMarket", marketAddress);
    
    // Fondear
    await testToken.connect(client).approve(marketAddress, rewardAmount);
    await taskMarket.connect(client).fundMarket();
    console.log("✅ Mercado fondeado");
    
    // Freelancer acepta
    await taskMarket.connect(freelancer).acceptTask();
    console.log("✅ Freelancer aceptó la tarea");

    // 7. Ejecutar trades de prueba
    console.log("\n📈 EJECUTANDO TRADES DE PRUEBA:");
    console.log("==============================");
    
    const trades = [
      { trader: trader1, amount: "100", type: "SUCCESS", description: "Trader1 apuesta por éxito" },
      { trader: trader2, amount: "80", type: "FAILURE", description: "Trader2 apuesta por fracaso" },
      { trader: trader1, amount: "150", type: "SUCCESS", description: "Trader1 dobla apuesta" },
      { trader: trader2, amount: "120", type: "FAILURE", description: "Trader2 aumenta posición" },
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
      
      // USAR 6 DECIMALES CORRECTOS
      const successTokens = ethers.formatUnits(successBalance, 6);
      const failureTokens = ethers.formatUnits(failureBalance, 6);
      
      console.log(`   💰 SUCCESS: ${successTokens}, FAILURE: ${failureTokens}`);
      
      // Verificar detección
      const totalTokens = Number(successTokens) + Number(failureTokens);
      if (totalTokens >= 1) { // Threshold realista
        console.log(`   ✅ TOKENS DETECTABLES: ${totalTokens.toFixed(2)} total`);
      } else {
        console.log(`   ⚠️  Tokens pequeños: ${totalTokens.toFixed(6)}`);
      }
      
      // Precios del mercado
      const successPrice = await taskMarket.getSuccessPrice();
      const failurePrice = await taskMarket.getFailurePrice();
      console.log(`   📈 Precios: SUCCESS ${successPrice}% | FAILURE ${failurePrice}%`);
    }

    // 8. Verificación final
    console.log("\n🎯 VERIFICACIÓN FINAL DEL PORTFOLIO:");
    console.log("====================================");
    
    const successToken = await taskMarket.successToken();
    const failureToken = await taskMarket.failureToken();
    
    const SuccessTokenContract = await ethers.getContractAt("OutcomeToken", successToken);
    const FailureTokenContract = await ethers.getContractAt("OutcomeToken", failureToken);

    // Verificar ambos traders
    for (const trader of [trader1, trader2]) {
      console.log(`\n👤 TRADER: ${trader.address}`);
      
      const successBalance = await SuccessTokenContract.balanceOf(trader.address);
      const failureBalance = await FailureTokenContract.balanceOf(trader.address);
      
      const successTokens = ethers.formatUnits(successBalance, 6);
      const failureTokens = ethers.formatUnits(failureBalance, 6);
      
      console.log(`   💰 SUCCESS tokens: ${successTokens}`);
      console.log(`   💰 FAILURE tokens: ${failureTokens}`);
      
      const hasPosition = Number(successTokens) >= 0.01 || Number(failureTokens) >= 0.01;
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

    // 9. Información para el frontend
    console.log("\n🌐 CONFIGURACIÓN PARA FRONTEND:");
    console.log("==============================");
    
    const frontendConfig = {
      addresses: {
        MarketFactory: marketFactoryAddress,
        TestToken: testTokenAddress,
        TestMarket: marketAddress
      },
      marketInfo: {
        id: marketId.toString(),
        description: "🚀 MERCADO OPTIMIZADO - Portfolio Testing",
        rewardAmount: "1000",
        totalVolume: totalVolume.toString()
      },
      testAccounts: {
        client: client.address,
        freelancer: freelancer.address,
        resolver: resolver.address,
        trader1: trader1.address,
        trader2: trader2.address
      },
      tokens: {
        success: successToken,
        failure: failureToken
      },
      status: "ready_for_testing"
    };

    console.log(JSON.stringify(frontendConfig, null, 2));

    // 10. Actualizar config.ts
    console.log("\n📝 Actualizando config del frontend...");
    const configUpdate = `
// Direcciones actualizadas - ${new Date().toISOString()}
export const CONFIG = {
  CONTRACTS: {
    MarketFactory: "${marketFactoryAddress}",
    TestToken: "${testTokenAddress}",
  },
  
  // ... resto de la configuración
};`;

    console.log("✅ Configuración lista para copiar");

    console.log("\n🎉 ¡SISTEMA OPTIMIZADO DESPLEGADO!");
    console.log("=================================");
    console.log("✅ MarketFactory:", marketFactoryAddress);
    console.log("✅ TestToken:", testTokenAddress);
    console.log("✅ Mercado de prueba:", marketAddress);
    console.log("✅ Trades ejecutados:", trades.length);
    console.log("✅ Volumen total:", totalVolume, "TUSDC");
    console.log("✅ Portfolio listo para probar");
    
    console.log("\n🎯 PRÓXIMOS PASOS:");
    console.log("1. Actualizar frontend/lib/config.ts con las nuevas direcciones");
    console.log("2. Conectar MetaMask con las cuentas de prueba");
    console.log("3. Verificar que el portfolio detecta las posiciones");
    console.log("4. ¡Disfrutar del portfolio funcional!");

  } catch (error) {
    console.error("❌ Error durante el despliegue:", error);
    throw error;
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
