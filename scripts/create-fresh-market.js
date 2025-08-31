const { ethers } = require("hardhat");

// Direcciones de los contratos desplegados
const ADDRESSES = {
  MarketFactory: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
  TestToken: "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0"
};

async function main() {
  console.log("🆕 Creando Mercado Fresco para Pruebas de P&L");
  console.log("=============================================");
  
  const [deployer, client, freelancer, resolver] = await ethers.getSigners();
  
  console.log("👥 Participantes:");
  console.log("- Cliente:", client.address);
  console.log("- Freelancer:", freelancer.address);
  console.log("- Resolver:", resolver.address);

  // Conectar a los contratos
  const MarketFactory = await ethers.getContractFactory("MarketFactory");
  const TaskMarket = await ethers.getContractFactory("TaskMarket");
  const TestERC20 = await ethers.getContractFactory("TestERC20");
  
  const marketFactory = MarketFactory.attach(ADDRESSES.MarketFactory);
  const testToken = TestERC20.attach(ADDRESSES.TestToken);

  try {
    // 1. Cliente crea un nuevo mercado
    console.log("\n📦 Cliente crea nuevo mercado para P&L testing...");
    const rewardAmount = ethers.parseUnits("3000", 6); // 3,000 TUSDC
    
    const tx = await marketFactory.connect(client).createMarket(
      "🧪 MERCADO DE PRUEBA P&L - Desarrollar Dashboard Analytics",
      "1. Componentes React modernos\n2. Gráficos interactivos\n3. API REST integrada\n4. Tests E2E completos",
      "- Código fuente en GitHub\n- Demo en vivo\n- Documentación técnica\n- Video explicativo",
      resolver.address,
      ADDRESSES.TestToken,
      rewardAmount
    );
    
    const receipt = await tx.wait();
    const marketCreatedEvent = receipt.logs.find(
      log => log.fragment && log.fragment.name === "MarketCreated"
    );
    
    const marketAddress = marketCreatedEvent.args[1];
    console.log("✅ Mercado creado:", marketAddress);
    console.log("💰 Recompensa:", "3,000 TUSDC");

    // 2. Cliente financia el mercado
    console.log("\n💸 Cliente financia el mercado...");
    const taskMarket = TaskMarket.attach(marketAddress);
    
    let fundTx = await testToken.connect(client).approve(marketAddress, rewardAmount);
    await fundTx.wait();
    
    fundTx = await taskMarket.connect(client).fundMarket();
    await fundTx.wait();
    console.log("✅ Mercado financiado y listo para aceptación");

    // 3. Verificar estado
    const finalState = await taskMarket.currentState();
    console.log(`📊 Estado final: ${finalState} (debe ser 0 = Open)`);

    console.log("\n🎯 ¡MERCADO LISTO PARA PRUEBAS!");
    console.log("=====================================");
    console.log(`📍 Dirección del mercado: ${marketAddress}`);
    console.log("📋 Próximos pasos para probar P&L:");
    console.log("1. 👷 Freelancer acepta la tarea");
    console.log("2. 💰 Cliente compra tokens SUCCESS");
    console.log("3. 💰 Deployer compra tokens FAILURE");
    console.log("4. 📊 Verificar P&L en tiempo real");
    console.log("\n🌐 Frontend: http://localhost:3000");

  } catch (error) {
    console.error("❌ Error creando mercado:", error);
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

