const { ethers } = require("hardhat");

// Direcciones de los contratos desplegados
const ADDRESSES = {
  MarketFactory: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
  TestToken: "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0"
};

async function main() {
  console.log("⚡ Configuración rápida de Labora...");
  
  const [deployer, client, freelancer, resolver] = await ethers.getSigners();
  
  console.log("👥 Participantes:");
  console.log("- Deployer:", deployer.address);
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
    // 1. Aprobar resolver
    console.log("\n⚙️ Aprobando resolver...");
    let tx = await marketFactory.setResolverApproval(resolver.address, true);
    await tx.wait();
    console.log("✅ Resolver aprobado");

    // 2. Crear mercado para trading
    console.log("\n📦 Creando mercado para trading...");
    const rewardAmount = ethers.parseUnits("1000", 6);
    
    tx = await marketFactory.connect(client).createMarket(
      "Desarrollar DApp de trading - LISTO PARA TRADING",
      resolver.address,
      ADDRESSES.TestToken,
      rewardAmount
    );
    
    const receipt = await tx.wait();
    const marketCreatedEvent = receipt.logs.find(
      log => log.fragment && log.fragment.name === "MarketCreated"
    );
    
    let marketAddress;
    if (marketCreatedEvent) {
      marketAddress = marketCreatedEvent.args[1];
      console.log("✅ Mercado creado en:", marketAddress);
    }

    // 3. Financiar el mercado
    console.log("\n💸 Financiando mercado...");
    const taskMarket = TaskMarket.attach(marketAddress);
    
    tx = await testToken.connect(client).approve(marketAddress, rewardAmount);
    await tx.wait();
    
    tx = await taskMarket.connect(client).fundMarket();
    await tx.wait();
    console.log("✅ Mercado financiado");

    // 4. Freelancer acepta la tarea
    console.log("\n👷 Freelancer acepta tarea...");
    tx = await taskMarket.connect(freelancer).acceptTask();
    await tx.wait();
    console.log("✅ Tarea aceptada - AHORA PUEDES HACER TRADING!");

    // 5. Ver precios del mercado
    const successPrice = await taskMarket.getSuccessPrice();
    const failurePrice = await taskMarket.getFailurePrice();
    console.log("\n📊 Precios actuales:");
    console.log(`SUCCESS: ${successPrice}%`);
    console.log(`FAILURE: ${failurePrice}%`);

    console.log("\n🎉 ¡Configuración completada!");
    console.log("🔥 ¡EL MERCADO ESTÁ LISTO PARA TRADING!");
    console.log("📱 Ve a http://localhost:3000 y prueba comprar tokens");
    console.log("💰 Todas las cuentas tienen 50,000 TUSDC");

  } catch (error) {
    console.error("❌ Error en la configuración:", error);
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
