const { ethers } = require("hardhat");

async function main() {
  console.log("🚀 DESPLIEGUE SIMPLE Y DIRECTO");
  console.log("==============================");
  
  const [deployer] = await ethers.getSigners();
  console.log(`👤 Deployer: ${deployer.address}`);
  
  // 1. Desplegar TestERC20 primero
  console.log("\n💰 Desplegando TestERC20...");
  const TestERC20 = await ethers.getContractFactory("TestERC20");
  const testToken = await TestERC20.deploy("Test USDC", "TUSDC", 6);
  await testToken.waitForDeployment();
  
  const tokenAddress = await testToken.getAddress();
  console.log(`✅ TestERC20 desplegado en: ${tokenAddress}`);
  
  // Verificar que funciona
  const name = await testToken.name();
  const symbol = await testToken.symbol();
  const decimals = await testToken.decimals();
  console.log(`   Nombre: ${name}, Símbolo: ${symbol}, Decimales: ${decimals}`);
  
  // 2. Distribuir tokens inmediatamente
  console.log("\n💸 Distribuyendo tokens...");
  
  const accounts = [
    { address: "0x70997970C51812dc3A010C7d01b50e0d17dc79C8", amount: "50000", name: "Cliente" },
    { address: "0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65", amount: "25000", name: "Miguel" },
    { address: "0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc", amount: "25000", name: "Sofia" },
    { address: "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC", amount: "10000", name: "Alex" },
    { address: "0x90F79bf6EB2c4f870365E785982E1f101E93b906", amount: "5000", name: "Patricia" }
  ];
  
  for (const account of accounts) {
    try {
      const amount = ethers.parseUnits(account.amount, 6);
      const tx = await testToken.mint(account.address, amount);
      await tx.wait();
      console.log(`✅ ${account.name}: ${account.amount} TUSDC`);
    } catch (error) {
      console.log(`❌ Error con ${account.name}: ${error.message}`);
    }
  }
  
  // 3. Verificar balances
  console.log("\n📊 Verificando balances...");
  for (const account of accounts) {
    try {
      const balance = await testToken.balanceOf(account.address);
      const formatted = ethers.formatUnits(balance, 6);
      console.log(`   ${account.name}: ${formatted} TUSDC`);
    } catch (error) {
      console.log(`   ❌ Error leyendo ${account.name}: ${error.message}`);
    }
  }
  
  // 4. Desplegar MarketFactory
  console.log("\n🏭 Desplegando MarketFactory...");
  const MarketFactory = await ethers.getContractFactory("MarketFactory");
  const marketFactory = await MarketFactory.deploy(
    deployer.address, // owner
    deployer.address, // fee recipient
    250 // 2.5% fee
  );
  await marketFactory.waitForDeployment();
  
  const factoryAddress = await marketFactory.getAddress();
  console.log(`✅ MarketFactory desplegado en: ${factoryAddress}`);
  
  // Configurar resolver
  await marketFactory.setResolverApproval(deployer.address, true);
  console.log("✅ Resolver configurado");
  
  // Configurar token
  await marketFactory.setTokenSupport(tokenAddress, true);
  console.log("✅ Token configurado");
  
  console.log("\n🎉 DESPLIEGUE COMPLETADO");
  console.log("========================");
  console.log(`🏭 MarketFactory: ${factoryAddress}`);
  console.log(`💰 TestToken: ${tokenAddress}`);
  
  console.log(`\n📋 ACTUALIZAR FRONTEND CON ESTAS DIRECCIONES:`);
  console.log(`   MarketFactory: "${factoryAddress}"`);
  console.log(`   TestToken: "${tokenAddress}"`);
  
  // Verificar estado final
  const blockNumber = await ethers.provider.getBlockNumber();
  console.log(`\n📦 Bloque final: ${blockNumber}`);
}

if (require.main === module) {
  main()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error("❌ Error:", error);
      process.exit(1);
    });
}

module.exports = main;
