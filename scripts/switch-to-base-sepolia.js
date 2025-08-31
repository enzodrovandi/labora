const hre = require("hardhat");

async function main() {
  console.log("🔄 Cambiando a Base Sepolia...\n");

  // Configuración de Base Sepolia
  const BASE_SEPOLIA_CONFIG = {
    chainId: "0x14A34", // 84532 en hexadecimal
    chainName: "Base Sepolia",
    nativeCurrency: {
      name: "ETH",
      symbol: "ETH",
      decimals: 18,
    },
    rpcUrls: ["https://sepolia.base.org"],
    blockExplorerUrls: ["https://sepolia.basescan.org"],
  };

  console.log("📋 Configuración de Base Sepolia:");
  console.log(`   Chain ID: ${BASE_SEPOLIA_CONFIG.chainId} (84532)`);
  console.log(`   RPC URL: ${BASE_SEPOLIA_CONFIG.rpcUrls[0]}`);
  console.log(`   Explorer: ${BASE_SEPOLIA_CONFIG.blockExplorerUrls[0]}`);
  
  console.log("\n💡 Para cambiar manualmente en MetaMask:");
  console.log("1. Abre MetaMask");
  console.log("2. Haz clic en el selector de red (arriba)");
  console.log("3. Selecciona 'Base Sepolia'");
  console.log("4. Si no aparece, agrega la red manualmente:");
  console.log("   - Nombre: Base Sepolia");
  console.log("   - RPC URL: https://sepolia.base.org");
  console.log("   - Chain ID: 84532");
  console.log("   - Símbolo: ETH");
  console.log("   - Explorer: https://sepolia.basescan.org");

  console.log("\n🔗 Recursos útiles:");
  console.log("- Faucet ETH: https://faucet.quicknode.com/base/sepolia");
  console.log("- Block Explorer: https://sepolia.basescan.org");
  
  console.log("\n✅ Una vez en Base Sepolia, podrás:");
  console.log("- Crear mercados sin problemas");
  console.log("- Interactuar con los contratos desplegados");
  console.log("- Usar tus 0.04994 ETH para gas");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Error:", error);
    process.exit(1);
  });
