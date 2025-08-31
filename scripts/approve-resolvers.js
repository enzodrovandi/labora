const { ethers } = require("hardhat");

async function main() {
  console.log("🔧 Verificando y aprobando resolvers...");

  // Obtener cuentas
  const [deployer, client, freelancer, resolver, trader1, trader2] = await ethers.getSigners();
  
  console.log("📝 Usando cuenta:", deployer.address);

  // Direcciones de contratos desplegados
  const MARKET_FACTORY_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";

  // Obtener contrato
  const marketFactory = await ethers.getContractAt("MarketFactory", MARKET_FACTORY_ADDRESS);

  console.log("✅ Contrato obtenido");

  // Verificar resolvers aprobados actualmente
  console.log("\n📋 Resolvers aprobados actualmente:");
  
  const isResolver1Approved = await marketFactory.isResolverApproved(deployer.address);
  const isResolver2Approved = await marketFactory.isResolverApproved(resolver.address);
  const isResolver3Approved = await marketFactory.isResolverApproved(client.address);
  
  console.log(`   - Deployer (${deployer.address}): ${isResolver1Approved ? '✅' : '❌'}`);
  console.log(`   - Resolver (${resolver.address}): ${isResolver2Approved ? '✅' : '❌'}`);
  console.log(`   - Client (${client.address}): ${isResolver3Approved ? '✅' : '❌'}`);

  // Aprobar resolvers que no estén aprobados
  console.log("\n🔧 Aprobando resolvers...");
  
  if (!isResolver2Approved) {
    console.log("   - Aprobando resolver:", resolver.address);
    await marketFactory.setResolverApproval(resolver.address, true);
    console.log("   ✅ Resolver aprobado");
  }
  
  if (!isResolver3Approved) {
    console.log("   - Aprobando client como resolver:", client.address);
    await marketFactory.setResolverApproval(client.address, true);
    console.log("   ✅ Client aprobado como resolver");
  }

  // Verificar estado final
  console.log("\n📋 Estado final de resolvers:");
  
  const finalResolver1Approved = await marketFactory.isResolverApproved(deployer.address);
  const finalResolver2Approved = await marketFactory.isResolverApproved(resolver.address);
  const finalResolver3Approved = await marketFactory.isResolverApproved(client.address);
  
  console.log(`   - Deployer (${deployer.address}): ${finalResolver1Approved ? '✅' : '❌'}`);
  console.log(`   - Resolver (${resolver.address}): ${finalResolver2Approved ? '✅' : '❌'}`);
  console.log(`   - Client (${client.address}): ${finalResolver3Approved ? '✅' : '❌'}`);

  console.log("\n🎯 Configuración de resolvers completada!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Error:", error);
    process.exit(1);
  });
