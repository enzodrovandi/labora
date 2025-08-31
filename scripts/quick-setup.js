const { ethers } = require("hardhat");

// Direcciones actualizadas
const ADDRESSES = {
  MarketFactory: "0xE6E340D132b5f46d1e472DebcD681B2aBc16e57E",
  TestToken: "0x84eA74d481Ee0A5332c457a4d796187F6Ba67fEB"
};

async function main() {
  console.log("🚀 CONFIGURACIÓN RÁPIDA DE TESTING");
  console.log("==================================");
  
  const [deployer, client, freelancer, resolver, trader1, trader2] = await ethers.getSigners();
  
  console.log("👥 Usuarios:");
  console.log(`📋 Cliente: ${client.address}`);
  console.log(`📋 Freelancer: ${freelancer.address}`);
  console.log(`📋 Resolver: ${resolver.address}`);
  console.log(`📋 Trader1: ${trader1.address}`);
  console.log(`📋 Trader2: ${trader2.address}`);

  try {
    // Conectar a contratos
    const marketFactory = await ethers.getContractAt("MarketFactory", ADDRESSES.MarketFactory);
    const testToken = await ethers.getContractAt("TestERC20", ADDRESSES.TestToken);
    
    console.log("\n💰 Distribuyendo tokens...");
    
    // Distribuir tokens
    const amounts = {
      [client.address]: "50000",
      [freelancer.address]: "10000", 
      [trader1.address]: "25000",
      [trader2.address]: "25000",
      [resolver.address]: "5000"
    };

    for (const [address, amount] of Object.entries(amounts)) {
      const amountParsed = ethers.parseUnits(amount, 6);
      await testToken.mint(address, amountParsed);
      console.log(`✅ ${address}: ${amount} TUSDC`);
    }

    console.log("\n📦 Creando mercados de prueba...");
    
    // Asegurar que el resolver esté aprobado
    await marketFactory.setResolverApproval(resolver.address, true);
    
    // Crear 3 mercados simples
    const markets = [
      {
        description: "🚀 DApp Web3 Completa",
        requirements: "Smart contracts + Frontend React",
        deliverables: "Código fuente y demo funcional",
        reward: "2500"
      },
      {
        description: "📱 Landing Page Moderna",
        requirements: "Diseño responsivo y animaciones",
        deliverables: "Página web completamente funcional",
        reward: "800"
      },
      {
        description: "🎨 Sistema de Diseño UI/UX",
        requirements: "Guía de estilo y componentes React",
        deliverables: "Sistema de diseño funcional",
        reward: "1500"
      }
    ];

    const createdMarkets = [];
    
    for (let i = 0; i < markets.length; i++) {
      const market = markets[i];
      const rewardAmount = ethers.parseUnits(market.reward, 6);
      
      console.log(`\n📦 Creando: ${market.description}`);
      
      const tx = await marketFactory.connect(client).createMarket(
        market.description,
        market.requirements,
        market.deliverables,
        resolver.address,
        ADDRESSES.TestToken,
        rewardAmount
      );
      
      const receipt = await tx.wait();
      console.log(`✅ Mercado ${i} creado`);
      
      // Si es el primer mercado, lo vamos a fondear y hacer trading
      if (i === 0) {
        console.log("💰 Fondeando primer mercado...");
        
        // Obtener dirección del mercado
        const marketCount = await marketFactory.marketCount();
        const marketId = marketCount - 1n;
        const marketInfo = await marketFactory.getMarketInfo(marketId);
        const marketAddress = marketInfo.marketAddress;
        
        const taskMarket = await ethers.getContractAt("TaskMarket", marketAddress);
        
        // Fondear
        await testToken.connect(client).approve(marketAddress, rewardAmount);
        await taskMarket.connect(client).fundMarket();
        console.log("✅ Mercado fondeado");
        
        // Freelancer acepta
        await taskMarket.connect(freelancer).acceptTask();
        console.log("✅ Freelancer aceptó");
        
        // Hacer algunos trades
        console.log("📈 Ejecutando trades...");
        
        const trades = [
          { user: trader1, type: "SUCCESS", amount: "800" },
          { user: trader2, type: "FAILURE", amount: "300" },
          { user: trader1, type: "SUCCESS", amount: "500" }
        ];
        
        for (const trade of trades) {
          const amount = ethers.parseUnits(trade.amount, 6);
          await testToken.connect(trade.user).approve(marketAddress, amount);
          
          if (trade.type === "SUCCESS") {
            await taskMarket.connect(trade.user).buySuccess(amount);
          } else {
            await taskMarket.connect(trade.user).buyFailure(amount);
          }
          
          console.log(`✅ ${trade.user.address}: ${trade.amount} TUSDC en ${trade.type}`);
        }
        
        createdMarkets.push({
          id: marketId.toString(),
          address: marketAddress,
          description: market.description
        });
      }
    }

    console.log("\n🎯 CONFIGURACIÓN COMPLETADA");
    console.log("============================");
    console.log(`✅ ${markets.length} mercados creados`);
    console.log(`✅ 1 mercado con trading activo`);
    console.log(`✅ Todos los usuarios tienen balance`);
    
    console.log("\n🌐 PARA EL FRONTEND:");
    console.log(`MarketFactory: ${ADDRESSES.MarketFactory}`);
    console.log(`TestToken: ${ADDRESSES.TestToken}`);
    
    console.log("\n👥 CUENTAS PARA IMPORTAR EN METAMASK:");
    console.log(`Cliente: ${client.address}`);
    console.log(`Trader1: ${trader1.address}`);
    console.log(`Trader2: ${trader2.address}`);

    console.log("\n🎉 ¡Listo para probar el frontend!");
    console.log("Abre http://localhost:3000");

  } catch (error) {
    console.error("❌ Error:", error.message);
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
