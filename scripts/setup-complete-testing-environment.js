const { ethers } = require("hardhat");

/**
 * 🎯 SCRIPT COMPLETO DE TESTING ENVIRONMENT
 * Crea múltiples mercados en diferentes estados con balances y trades realistas
 * para probar todos los escenarios del portfolio frontend
 */

// Direcciones de contratos desplegados (actualizadas)
const ADDRESSES = {
  MarketFactory: "0x4A679253410272dd5232B3Ff7cF5dbB88f295319",
  TestToken: "0x09635F643e140090A9A8Dcd712eD6285858ceBef"
};

// Datos de mercados para crear
const MARKET_SCENARIOS = [
  {
    title: "🚀 DApp Web3 Completa",
    description: "Desarrollo de aplicación descentralizada con smart contracts y frontend moderno",
    requirements: "Smart contracts en Solidity, Frontend React/Next.js, Integración MetaMask, Tests completos",
    deliverables: "Código fuente, documentación técnica, demo funcional desplegado",
    reward: "2500",
    state: "WorkInProgress", // Con freelancer y trading activo
    trades: [
      { trader: "trader1", type: "SUCCESS", amount: "800" },
      { trader: "trader2", type: "FAILURE", amount: "300" },
      { trader: "trader1", type: "SUCCESS", amount: "500" },
      { trader: "trader2", type: "SUCCESS", amount: "400" }
    ]
  },
  {
    title: "📱 Landing Page Moderna",
    description: "Diseño y desarrollo de landing page responsive con animaciones",
    requirements: "Diseño responsivo, animaciones CSS, optimización SEO, formularios funcionales",
    deliverables: "Página web completamente funcional, código fuente, documentación de despliegue",
    reward: "800",
    state: "Open", // Fondeado pero sin freelancer
    trades: [
      { trader: "trader1", type: "SUCCESS", amount: "200" },
      { trader: "trader2", type: "FAILURE", amount: "150" }
    ]
  },
  {
    title: "🤖 Bot de Trading Automatizado",
    description: "Bot de trading automatizado para criptomonedas con estrategias avanzadas",
    requirements: "Algoritmos de trading, gestión de riesgos, API integrations, backtesting",
    deliverables: "Bot funcional, estrategias implementadas, documentación completa, resultados de backtesting",
    reward: "3500",
    state: "Submitted", // Trabajo entregado, esperando resolución
    trades: [
      { trader: "trader1", type: "SUCCESS", amount: "1200" },
      { trader: "trader2", type: "SUCCESS", amount: "800" },
      { trader: "trader1", type: "FAILURE", amount: "300" },
      { trader: "trader2", type: "SUCCESS", amount: "600" }
    ]
  },
  {
    title: "🎨 Sistema de Diseño UI/UX",
    description: "Creación de sistema de diseño completo con componentes reutilizables",
    requirements: "Guía de estilo, componentes React, documentación Storybook, tokens de diseño",
    deliverables: "Sistema de diseño funcional, biblioteca de componentes, documentación completa",
    reward: "1500",
    state: "Resolved", // Proyecto completado exitosamente
    trades: [
      { trader: "trader1", type: "SUCCESS", amount: "600" },
      { trader: "trader2", type: "SUCCESS", amount: "400" }
    ],
    wasSuccessful: true
  },
  {
    title: "⚡ API REST con Microservicios",
    description: "Desarrollo de API escalable con arquitectura de microservicios",
    requirements: "Node.js/Express, Docker, bases de datos, documentación OpenAPI, tests",
    deliverables: "API funcional, microservicios desplegados, documentación técnica, tests automatizados",
    reward: "2200",
    state: "Resolved", // Proyecto fallido
    trades: [
      { trader: "trader1", type: "FAILURE", amount: "500" },
      { trader: "trader2", type: "FAILURE", amount: "300" },
      { trader: "trader1", type: "SUCCESS", amount: "200" }
    ],
    wasSuccessful: false
  },
  {
    title: "🔐 Sistema de Autenticación",
    description: "Implementación de sistema de autenticación seguro con 2FA",
    requirements: "JWT tokens, 2FA, OAuth, encriptación, auditoría de seguridad",
    deliverables: "Sistema funcional, documentación de seguridad, tests de penetración",
    reward: "1800",
    state: "Open", // Solo creado, sin fondear
    trades: []
  }
];

// Información detallada de usuarios
const USER_INFO = {
  deployer: {
    name: "Administrador",
    role: "admin",
    bio: "Administrador principal del sistema Labora"
  },
  client: {
    name: "TechCorp Solutions",
    role: "client", 
    bio: "Empresa tecnológica especializada en soluciones digitales innovadoras"
  },
  freelancer: {
    name: "Alex DevMaster",
    role: "freelancer",
    bio: "Desarrollador Full-Stack con 8+ años de experiencia en Web3 y blockchain"
  },
  resolver: {
    name: "Dr. Patricia Evaluator",
    role: "resolver",
    bio: "Consultora técnica senior especializada en evaluación de proyectos de software"
  },
  trader1: {
    name: "Miguel Crypto",
    role: "trader",
    bio: "Trader experimentado en mercados de predicción y DeFi con enfoque en análisis técnico"
  },
  trader2: {
    name: "Sofia Markets",
    role: "trader", 
    bio: "Analista financiera especializada en mercados emergentes y tecnologías disruptivas"
  }
};

async function main() {
  console.log("🚀 CONFIGURANDO AMBIENTE COMPLETO DE TESTING");
  console.log("==============================================");
  
  const [deployer, client, freelancer, resolver, trader1, trader2] = await ethers.getSigners();
  
  console.log("\n👥 USUARIOS CONFIGURADOS:");
  const users = { deployer, client, freelancer, resolver, trader1, trader2 };
  Object.entries(users).forEach(([key, user]) => {
    const info = USER_INFO[key];
    console.log(`📋 ${info.name} (${key})`);
    console.log(`   📧 ${user.address}`);
    console.log(`   🏷️  ${info.role.toUpperCase()}`);
    console.log(`   📝 ${info.bio}`);
  });

  // Conectar a contratos
  const MarketFactory = await ethers.getContractFactory("MarketFactory");
  const TaskMarket = await ethers.getContractFactory("TaskMarket");
  const TestERC20 = await ethers.getContractFactory("TestERC20");
  
  const marketFactory = MarketFactory.attach(ADDRESSES.MarketFactory);
  const testToken = TestERC20.attach(ADDRESSES.TestToken);

  try {
    // 1. CONFIGURAR PERMISOS
    console.log("\n⚙️ CONFIGURANDO PERMISOS DEL SISTEMA...");
    
    // Aprobar resolver y token
    await marketFactory.setResolverApproval(resolver.address, true);
    await marketFactory.setTokenSupport(ADDRESSES.TestToken, true);
    console.log("✅ Resolver y token aprobados");

    // 2. DISTRIBUIR TOKENS GENEROSAMENTE
    console.log("\n💰 DISTRIBUYENDO TOKENS A USUARIOS...");
    
    const balances = {
      client: "50000",      // Cliente tiene mucho para fondear proyectos
      freelancer: "10000",  // Freelancer tiene algunos tokens
      trader1: "25000",     // Traders principales tienen buen balance
      trader2: "25000",
      resolver: "5000"      // Resolver tiene algunos tokens
    };

    for (const [userKey, amount] of Object.entries(balances)) {
      const user = users[userKey];
      const amountParsed = ethers.parseUnits(amount, 6);
      await testToken.mint(user.address, amountParsed);
      console.log(`✅ ${USER_INFO[userKey].name}: ${amount} TUSDC`);
    }

    console.log("\n💳 BALANCES FINALES:");
    for (const [userKey, user] of Object.entries(users)) {
      const balance = await testToken.balanceOf(user.address);
      const formatted = ethers.formatUnits(balance, 6);
      console.log(`   ${USER_INFO[userKey].name}: ${formatted} TUSDC`);
    }

    // 3. CREAR MERCADOS CON DIFERENTES ESTADOS
    console.log("\n🏭 CREANDO MERCADOS EN DIFERENTES ESTADOS...");
    
    const createdMarkets = [];

    for (let i = 0; i < MARKET_SCENARIOS.length; i++) {
      const scenario = MARKET_SCENARIOS[i];
      console.log(`\n📦 CREANDO MERCADO ${i + 1}/${MARKET_SCENARIOS.length}: ${scenario.title}`);
      
      const rewardAmount = ethers.parseUnits(scenario.reward, 6);
      
      // Crear mercado
      const tx = await marketFactory.connect(client).createMarket(
        scenario.description,
        scenario.requirements,
        scenario.deliverables,
        resolver.address,
        ADDRESSES.TestToken,
        rewardAmount
      );
      
      const receipt = await tx.wait();
      
      // Obtener dirección del mercado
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

      const taskMarket = TaskMarket.attach(marketAddress);
      
      console.log(`   ✅ Mercado creado - ID: ${marketId.toString()}`);
      console.log(`   📍 Dirección: ${marketAddress}`);
      console.log(`   💰 Recompensa: ${scenario.reward} TUSDC`);

      // Solo fondear si el estado no es "Open" sin fondear
      if (scenario.state !== "Open" || scenario.trades.length > 0) {
        // Fondear mercado
        await testToken.connect(client).approve(marketAddress, rewardAmount);
        await taskMarket.connect(client).fundMarket();
        console.log(`   ✅ Mercado fondeado`);

        // Hacer que el freelancer acepte si es necesario
        if (["WorkInProgress", "Submitted", "Resolved"].includes(scenario.state)) {
          await taskMarket.connect(freelancer).acceptTask();
          console.log(`   ✅ Freelancer aceptó la tarea`);
        }

        // Ejecutar trades si los hay
        if (scenario.trades.length > 0) {
          console.log(`   📈 Ejecutando ${scenario.trades.length} trades...`);
          
          for (const trade of scenario.trades) {
            const traderUser = users[trade.trader];
            const amount = ethers.parseUnits(trade.amount, 6);
            
            // Aprobar tokens
            await testToken.connect(traderUser).approve(marketAddress, amount);
            
            // Ejecutar trade
            if (trade.type === "SUCCESS") {
              await taskMarket.connect(traderUser).buySuccess(amount);
            } else {
              await taskMarket.connect(traderUser).buyFailure(amount);
            }
            
            console.log(`     🎯 ${USER_INFO[trade.trader].name}: ${trade.amount} TUSDC en ${trade.type}`);
          }
        }

        // Cambiar estados avanzados
        if (scenario.state === "Submitted") {
          await taskMarket.connect(freelancer).submitWork(`Trabajo completado para: ${scenario.title}`);
          console.log(`   ✅ Trabajo entregado`);
        } else if (scenario.state === "Resolved") {
          await taskMarket.connect(freelancer).submitWork(`Trabajo completado para: ${scenario.title}`);
          await taskMarket.connect(resolver).resolveMarket(scenario.wasSuccessful);
          console.log(`   ✅ Mercado resuelto como ${scenario.wasSuccessful ? 'ÉXITO' : 'FRACASO'}`);
        }
      }

      createdMarkets.push({
        id: marketId.toString(),
        address: marketAddress,
        title: scenario.title,
        reward: scenario.reward,
        state: scenario.state,
        trades: scenario.trades.length
      });

      // Pausa entre creaciones
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    // 4. RESUMEN FINAL
    console.log("\n🎯 RESUMEN DEL AMBIENTE DE TESTING");
    console.log("==================================");
    
    console.log("\n📊 MERCADOS CREADOS:");
    createdMarkets.forEach((market, index) => {
      console.log(`${index + 1}. ${market.title}`);
      console.log(`   💰 Recompensa: ${market.reward} TUSDC`);
      console.log(`   🔄 Estado: ${market.state}`);
      console.log(`   📈 Trades: ${market.trades}`);
      console.log(`   🏠 ID: ${market.id}`);
    });

    console.log("\n💳 BALANCES FINALES DESPUÉS DE TRADING:");
    for (const [userKey, user] of Object.entries(users)) {
      const balance = await testToken.balanceOf(user.address);
      const formatted = ethers.formatUnits(balance, 6);
      console.log(`   ${USER_INFO[userKey].name}: ${formatted} TUSDC`);
    }

    console.log("\n🌐 INFORMACIÓN PARA EL FRONTEND:");
    console.log("================================");
    console.log(`🏭 MarketFactory: ${ADDRESSES.MarketFactory}`);
    console.log(`💰 TestToken: ${ADDRESSES.TestToken}`);
    console.log(`📊 Total Mercados: ${createdMarkets.length}`);
    console.log(`🎯 Con Trading Activo: ${createdMarkets.filter(m => m.trades > 0).length}`);
    
    console.log("\n👥 CUENTAS PARA PROBAR EN FRONTEND:");
    Object.entries(users).forEach(([key, user]) => {
      const info = USER_INFO[key];
      console.log(`📋 ${info.name} (${info.role}): ${user.address}`);
    });

    console.log("\n🎯 ESCENARIOS DISPONIBLES PARA TESTING:");
    console.log("1. 🟢 Portfolio con posiciones activas (trader1, trader2)");
    console.log("2. 🔵 Dashboard con mercados en diferentes estados");
    console.log("3. 🟡 Trading en mercados abiertos y en progreso");
    console.log("4. 🟣 Resolución y claim de ganancias en mercados resueltos");
    console.log("5. 🔶 Gestión de mercados para clientes");
    console.log("6. 🔷 Aceptación de tareas para freelancers");

    console.log("\n🚀 NEXT STEPS:");
    console.log("1. Abrir frontend: http://localhost:3000");
    console.log("2. Conectar MetaMask con red Hardhat Local");
    console.log("3. Importar cualquier cuenta para ver diferentes roles");
    console.log("4. ¡Explorar todos los escenarios creados!");

    console.log("\n🎉 ¡AMBIENTE DE TESTING CONFIGURADO EXITOSAMENTE!");

  } catch (error) {
    console.error("❌ Error configurando ambiente:", error);
    console.error("Stack:", error.stack);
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
