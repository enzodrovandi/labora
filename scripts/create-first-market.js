const hre = require("hardhat");
const fs = require("fs");

async function main() {
  console.log("🏗️ Creando primer mercado en Base Sepolia...\n");

  const deploymentInfo = JSON.parse(fs.readFileSync("deployment-base-sepolia.json", "utf8"));
  const [signer] = await hre.ethers.getSigners();
  
  // Conectar a los contratos
  const testToken = await hre.ethers.getContractAt("TestERC20", deploymentInfo.contracts.TestToken);
  const marketFactory = await hre.ethers.getContractAt("MarketFactory", deploymentInfo.contracts.MarketFactory);
  
  // Datos del mercado
  const marketData = {
    title: "Desarrollo de Smart Contract DeFi",
    description: "Necesito un desarrollador para crear un protocolo de yield farming en Base",
    imageUrl: "https://picsum.photos/400/300?random=1",
    taskDeadline: Math.floor(Date.now() / 1000) + 30 * 24 * 60 * 60, // 30 días
    resolutionDeadline: Math.floor(Date.now() / 1000) + 35 * 24 * 60 * 60, // 35 días
    budget: hre.ethers.parseUnits("5000", 6), // 5,000 USDC
    outcomes: ["Completado", "Incompleto"]
  };

  console.log("📋 Creando mercado:");
  console.log(`   Título: ${marketData.title}`);
  console.log(`   Presupuesto: 5,000 TUSDC`);
  console.log(`   Duración: 30 días\n`);

  // Verificar balance
  const balance = await testToken.balanceOf(signer.address);
  console.log(`💰 Tu balance: ${hre.ethers.formatUnits(balance, 6)} TUSDC`);
  
  if (balance < marketData.budget) {
    console.log("❌ No tienes suficientes tokens para crear este mercado");
    return;
  }

  // Aprobar tokens
  console.log("📝 Aprobando tokens...");
  const approveTx = await testToken.approve(
    await marketFactory.getAddress(),
    marketData.budget
  );
  await approveTx.wait();
  console.log("✅ Tokens aprobados");

  // Crear mercado
  console.log("\n🚀 Creando mercado...");
  const createTx = await marketFactory.createMarket(
    marketData.title,
    marketData.description,
    marketData.imageUrl,
    marketData.taskDeadline,
    marketData.resolutionDeadline,
    marketData.budget,
    await testToken.getAddress(),
    marketData.outcomes
  );
  
  const receipt = await createTx.wait();
  
  // Buscar el evento MarketCreated
  const marketCreatedEvent = receipt.logs.find(
    log => {
      try {
        const parsed = marketFactory.interface.parseLog(log);
        return parsed.name === "MarketCreated";
      } catch {
        return false;
      }
    }
  );

  if (marketCreatedEvent) {
    const parsed = marketFactory.interface.parseLog(marketCreatedEvent);
    console.log(`\n✅ ¡Mercado creado exitosamente!`);
    console.log(`📍 Dirección del mercado: ${parsed.args.marketAddress}`);
    console.log(`🆔 ID del mercado: ${parsed.args.marketId}`);
    console.log(`\n🌐 Ver en BaseScan: https://sepolia.basescan.org/address/${parsed.args.marketAddress}`);
  }

  console.log("\n🎉 ¡Ya puedes ver tu mercado en el frontend!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Error:", error);
    process.exit(1);
  });
