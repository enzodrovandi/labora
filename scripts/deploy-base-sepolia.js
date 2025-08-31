const hre = require("hardhat");

async function main() {
  console.log("🚀 Iniciando deployment en Base Sepolia...");
  
  // Verificar que estamos en la red correcta
  const network = await hre.ethers.provider.getNetwork();
  console.log(`📡 Red actual: ${network.name} (Chain ID: ${network.chainId})`);
  
  if (network.chainId !== 84532n) {
    throw new Error("❌ No estás conectado a Base Sepolia (Chain ID: 84532)");
  }

  // Obtener el deployer
  const [deployer] = await hre.ethers.getSigners();
  console.log(`👤 Deployer: ${deployer.address}`);
  
  // Verificar balance
  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log(`💰 Balance: ${hre.ethers.formatEther(balance)} ETH`);
  
  if (balance === 0n) {
    console.log("⚠️  ADVERTENCIA: Tu cuenta no tiene ETH para pagar el gas");
    console.log("🔗 Obtén ETH de testnet en: https://faucet.quicknode.com/base/sepolia");
    return;
  }

  console.log("\n📋 Deployando contratos...\n");

  // 1. Deploy TestERC20 (TUSDC)
  console.log("1️⃣ Deployando TestERC20 (TUSDC)...");
  const TestERC20 = await hre.ethers.getContractFactory("TestERC20");
  const testToken = await TestERC20.deploy("Test USDC", "TUSDC", 6);
  await testToken.waitForDeployment();
  const testTokenAddress = await testToken.getAddress();
  console.log(`✅ TestERC20 deployado en: ${testTokenAddress}`);

  // 2. Deploy MarketFactory
  console.log("\n2️⃣ Deployando MarketFactory...");
  const MarketFactory = await hre.ethers.getContractFactory("MarketFactory");
  const marketFactory = await MarketFactory.deploy(
    deployer.address,     // owner
    deployer.address,     // feeRecipient (puede ser la misma cuenta o una diferente)
    100                   // platformFeePercentage (1% = 100 basis points)
  );
  await marketFactory.waitForDeployment();
  const marketFactoryAddress = await marketFactory.getAddress();
  console.log(`✅ MarketFactory deployado en: ${marketFactoryAddress}`);

  // 3. Crear un mercado de prueba
  console.log("\n3️⃣ Creando mercado de prueba...");
  const marketData = {
    title: "Desarrollo de Plataforma DeFi - Base Sepolia Test",
    description: "Proyecto de prueba en Base Sepolia para desarrollo de plataforma DeFi con integración de smart contracts",
    imageUrl: "https://picsum.photos/400/300?random=1",
    taskDeadline: Math.floor(Date.now() / 1000) + 30 * 24 * 60 * 60, // 30 días
    resolutionDeadline: Math.floor(Date.now() / 1000) + 35 * 24 * 60 * 60, // 35 días
    budget: hre.ethers.parseUnits("10000", 6), // 10,000 USDC
    collateralToken: testTokenAddress,
    outcomes: ["Completado", "Incompleto"]
  };

  // Aprobar tokens para el MarketFactory
  console.log("📝 Aprobando tokens...");
  await testToken.approve(marketFactoryAddress, marketData.budget);
  
  // Crear el mercado
  console.log("🏗️ Creando mercado...");
  const tx = await marketFactory.createMarket(
    marketData.title,
    marketData.description,
    marketData.imageUrl,
    marketData.taskDeadline,
    marketData.resolutionDeadline,
    marketData.budget,
    marketData.collateralToken,
    marketData.outcomes
  );
  
  const receipt = await tx.wait();
  const marketCreatedEvent = receipt.logs.find(
    log => log.topics[0] === marketFactory.interface.getEvent("MarketCreated").topicHash
  );
  
  if (marketCreatedEvent) {
    const decodedEvent = marketFactory.interface.parseLog({
      topics: marketCreatedEvent.topics,
      data: marketCreatedEvent.data
    });
    console.log(`✅ Mercado creado en: ${decodedEvent.args.marketAddress}`);
  }

  // Guardar las direcciones
  const deploymentInfo = {
    network: "Base Sepolia",
    chainId: 84532,
    deploymentDate: new Date().toISOString(),
    contracts: {
      TestToken: testTokenAddress,
      MarketFactory: marketFactoryAddress
    },
    deployer: deployer.address
  };

  console.log("\n🎉 ¡Deployment completado!");
  console.log("\n📄 Información del deployment:");
  console.log(JSON.stringify(deploymentInfo, null, 2));

  // Crear archivo con la información del deployment
  const fs = require("fs");
  fs.writeFileSync(
    "deployment-base-sepolia.json",
    JSON.stringify(deploymentInfo, null, 2)
  );
  console.log("\n💾 Información guardada en deployment-base-sepolia.json");

  console.log("\n📌 Próximos pasos:");
  console.log("1. Actualiza las direcciones en frontend/lib/config.ts");
  console.log("2. Verifica los contratos en BaseScan (opcional)");
  console.log("3. Mintea algunos tokens de prueba con: npx hardhat run scripts/mint-test-tokens.js --network baseSepolia");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Error durante el deployment:", error);
    process.exit(1);
  });
