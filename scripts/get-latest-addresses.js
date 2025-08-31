const { ethers } = require("hardhat");

async function main() {
  console.log("🔍 Obteniendo direcciones de contratos más recientes...");
  
  const [deployer] = await ethers.getSigners();
  console.log("📝 Deployer:", deployer.address);
  
  // Obtener el provider
  const provider = ethers.provider;
  
  // Obtener el último bloque
  const latestBlock = await provider.getBlockNumber();
  console.log("📦 Último bloque:", latestBlock);
  
  // Buscar contratos en los últimos bloques
  console.log("\n🔍 Buscando contratos desplegados recientemente...");
  
  for (let i = latestBlock; i >= Math.max(0, latestBlock - 20); i--) {
    try {
      const block = await provider.getBlock(i, true);
      if (block && block.transactions) {
        for (const tx of block.transactions) {
          if (tx.to === null && tx.contractAddress) {
            console.log(`🏗️ Bloque ${i}: ${tx.contractAddress}`);
            
            // Intentar identificar el tipo de contrato
            try {
              const code = await provider.getCode(tx.contractAddress);
              if (code !== "0x") {
                console.log(`   📄 Código encontrado (${code.length} bytes)`);
              }
            } catch (error) {
              // Ignorar errores al obtener el código
            }
          }
        }
      }
    } catch (error) {
      // Continuar con el siguiente bloque
    }
  }
  
  console.log("\n💡 Para obtener las direcciones exactas del último despliegue:");
  console.log("npx hardhat run scripts/deploy.js --network localhost");
  console.log("\n💡 Para probar el sistema completo:");
  console.log("npx hardhat run scripts/test-complete-flow.js --network localhost");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
