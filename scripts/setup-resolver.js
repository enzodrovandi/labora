const { ethers } = require("hardhat");

async function main() {
  console.log("⚙️ Configurando resolver aprobado...");
  
  // Direcciones actualizadas
  const MARKET_FACTORY_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
  
  const [deployer, client, freelancer, resolver, trader1, trader2] = await ethers.getSigners();
  
  console.log("👥 Cuentas:");
  console.log("- Deployer:", deployer.address);
  console.log("- Resolver:", resolver.address);
  
  // Conectar al MarketFactory
  const MarketFactory = await ethers.getContractFactory("MarketFactory");
  const marketFactory = MarketFactory.attach(MARKET_FACTORY_ADDRESS);
  
  try {
    // Aprobar el resolver
    console.log("\n✅ Aprobando resolver...");
    const approveTx = await marketFactory.setResolverApproval(resolver.address, true);
    await approveTx.wait();
    console.log("✅ Resolver aprobado exitosamente");
    
    // Verificar que está aprobado
    const isApproved = await marketFactory.isResolverApproved(resolver.address);
    console.log(`🔍 Resolver aprobado: ${isApproved}`);
    
    console.log("\n🎉 Configuración completada!");
    
  } catch (error) {
    console.error("❌ Error configurando resolver:", error);
    throw error;
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
