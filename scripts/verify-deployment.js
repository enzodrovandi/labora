const hre = require("hardhat");
const fs = require("fs");

async function main() {
  console.log("🔍 Verificando deployment en Base Sepolia...\n");

  // Leer información del deployment
  const deploymentInfo = JSON.parse(fs.readFileSync("deployment-base-sepolia.json", "utf8"));
  
  const [signer] = await hre.ethers.getSigners();
  console.log(`👤 Cuenta conectada: ${signer.address}`);
  
  // Verificar la red
  const network = await hre.ethers.provider.getNetwork();
  console.log(`📡 Red: ${network.name} (Chain ID: ${network.chainId})\n`);

  // Verificar TestToken
  console.log("1️⃣ Verificando TestToken...");
  try {
    const testToken = await hre.ethers.getContractAt("TestERC20", deploymentInfo.contracts.TestToken);
    const name = await testToken.name();
    const symbol = await testToken.symbol();
    const decimals = await testToken.decimals();
    const balance = await testToken.balanceOf(signer.address);
    
    console.log(`   ✅ Nombre: ${name}`);
    console.log(`   ✅ Símbolo: ${symbol}`);
    console.log(`   ✅ Decimales: ${decimals}`);
    console.log(`   ✅ Tu balance: ${hre.ethers.formatUnits(balance, decimals)} ${symbol}`);
  } catch (error) {
    console.log(`   ❌ Error: ${error.message}`);
  }

  // Verificar MarketFactory
  console.log("\n2️⃣ Verificando MarketFactory...");
  try {
    const marketFactory = await hre.ethers.getContractAt("MarketFactory", deploymentInfo.contracts.MarketFactory);
    const owner = await marketFactory.owner();
    const marketCount = await marketFactory.marketCount();
    const feePercentage = await marketFactory.platformFeePercentage();
    
    console.log(`   ✅ Owner: ${owner}`);
    console.log(`   ✅ Mercados creados: ${marketCount}`);
    console.log(`   ✅ Fee de plataforma: ${feePercentage / 100}%`);
  } catch (error) {
    console.log(`   ❌ Error: ${error.message}`);
  }

  console.log("\n✨ Verificación completada");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Error:", error);
    process.exit(1);
  });
