const { ethers } = require("hardhat");

async function main() {
  console.log("🔍 Obteniendo direcciones de contratos actuales...");
  
  const [deployer] = await ethers.getSigners();
  console.log("📝 Deployer:", deployer.address);
  
  // Obtener direcciones de los contratos desplegados
  const marketFactoryAddress = await ethers.provider.getStorageAt(
    "0x0000000000000000000000000000000000000000",
    0
  ).catch(() => null);
  
  // Intentar obtener las direcciones de los contratos más recientes
  const latestBlock = await ethers.provider.getBlockNumber();
  console.log("📦 Último bloque:", latestBlock);
  
  // Buscar contratos en los últimos bloques
  for (let i = latestBlock; i >= Math.max(0, latestBlock - 10); i--) {
    try {
      const block = await ethers.provider.getBlock(i, true);
      if (block && block.transactions) {
        for (const tx of block.transactions) {
          if (tx.to === null && tx.contractAddress) {
            console.log(`🏗️ Contrato desplegado en bloque ${i}: ${tx.contractAddress}`);
          }
        }
      }
    } catch (error) {
      // Continuar con el siguiente bloque
    }
  }
  
  console.log("\n💡 Para obtener las direcciones exactas, ejecuta:");
  console.log("npx hardhat run scripts/deploy.js --network localhost");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

