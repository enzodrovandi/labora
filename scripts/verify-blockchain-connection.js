const { ethers } = require("hardhat");

async function main() {
  console.log("🔗 VERIFICANDO CONEXIÓN A BLOCKCHAIN");
  console.log("===================================");
  
  try {
    // Verificar conexión básica
    const network = await ethers.provider.getNetwork();
    console.log(`🌐 Red: ${network.name} (chainId: ${network.chainId})`);
    
    const blockNumber = await ethers.provider.getBlockNumber();
    console.log(`📦 Bloque actual: ${blockNumber}`);
    
    // Verificar cuentas
    const [deployer] = await ethers.getSigners();
    console.log(`👤 Deployer: ${deployer.address}`);
    
    const balance = await ethers.provider.getBalance(deployer.address);
    console.log(`💰 Balance ETH: ${ethers.formatEther(balance)} ETH`);
    
    // Buscar eventos de despliegue en los últimos bloques
    console.log(`\n🔍 Buscando eventos de despliegue...`);
    
    if (blockNumber > 0) {
      // Obtener logs de los últimos 10 bloques
      const fromBlock = Math.max(0, blockNumber - 10);
      
      console.log(`   Buscando desde bloque ${fromBlock} hasta ${blockNumber}`);
      
      const logs = await ethers.provider.getLogs({
        fromBlock: fromBlock,
        toBlock: blockNumber
      });
      
      console.log(`   Encontrados ${logs.length} logs`);
      
      // Buscar direcciones que parecen contratos
      const possibleContracts = new Set();
      
      for (const log of logs) {
        if (log.address && log.address !== ethers.ZeroAddress) {
          possibleContracts.add(log.address);
        }
      }
      
      console.log(`\n📦 Posibles contratos encontrados:`);
      for (const address of possibleContracts) {
        const code = await ethers.provider.getCode(address);
        if (code !== "0x") {
          console.log(`   ✅ ${address} (tiene código)`);
          
          // Intentar determinar qué tipo de contrato es
          try {
            const testToken = await ethers.getContractAt("TestERC20", address);
            const name = await testToken.name();
            console.log(`      💰 Token: ${name}`);
          } catch (e1) {
            try {
              const factory = await ethers.getContractAt("MarketFactory", address);
              const owner = await factory.owner();
              console.log(`      🏭 Factory owner: ${owner}`);
            } catch (e2) {
              console.log(`      🔧 Contrato desconocido`);
            }
          }
        } else {
          console.log(`   ❌ ${address} (sin código)`);
        }
      }
    } else {
      console.log(`   ⚠️ No hay bloques minados aún`);
    }
    
  } catch (error) {
    console.error("❌ Error de conexión:", error.message);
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
