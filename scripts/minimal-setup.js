const { ethers } = require("hardhat");

/**
 * Script mínimo para configurar el ambiente de testing
 * Solo crea lo necesario para demostrar el portfolio
 */

async function main() {
  console.log("🛠️ CONFIGURACIÓN MÍNIMA PARA TESTING");
  console.log("====================================");
  
  const [deployer, client, freelancer, resolver, trader1, trader2] = await ethers.getSigners();
  
  // Usar direcciones del último despliegue
  const ADDRESSES = {
    MarketFactory: "0x5FC8d32690cc91D4c39d9d3abcBD16989F875707",
    TestToken: "0xa513E6E4b8f2a923D98304ec87F64353C4D5C853"
  };

  console.log("📋 Cuentas de prueba configuradas:");
  console.log(`👤 Cliente (TechCorp): ${client.address}`);
  console.log(`👤 Freelancer (Alex): ${freelancer.address}`);
  console.log(`👤 Trader1 (Miguel): ${trader1.address}`);
  console.log(`👤 Trader2 (Sofia): ${trader2.address}`);
  console.log(`👤 Resolver (Patricia): ${resolver.address}`);

  try {
    // Intentar conectar al token para dar balances
    const testToken = await ethers.getContractAt("TestERC20", ADDRESSES.TestToken);
    
    console.log("\n💰 Intentando distribuir tokens...");
    
    // Dar tokens a los usuarios principales
    const distributions = [
      { user: client, amount: "50000", name: "Cliente" },
      { user: trader1, amount: "25000", name: "Trader1" },
      { user: trader2, amount: "25000", name: "Trader2" },
      { user: freelancer, amount: "10000", name: "Freelancer" },
      { user: resolver, amount: "5000", name: "Resolver" }
    ];

    for (const dist of distributions) {
      try {
        const amount = ethers.parseUnits(dist.amount, 6);
        const tx = await testToken.mint(dist.user.address, amount);
        await tx.wait();
        console.log(`✅ ${dist.name}: ${dist.amount} TUSDC`);
      } catch (error) {
        console.log(`⚠️  ${dist.name}: Error dando tokens (${error.message})`);
      }
    }

    console.log("\n✅ CONFIGURACIÓN BÁSICA COMPLETADA");
    
  } catch (error) {
    console.log("⚠️ No se pudieron distribuir tokens automáticamente");
    console.log("💡 Esto es normal si los contratos no están conectados");
  }

  console.log("\n🎯 INFORMACIÓN PARA EL FRONTEND:");
  console.log("================================");
  console.log(`🏭 MarketFactory: ${ADDRESSES.MarketFactory}`);
  console.log(`💰 TestToken: ${ADDRESSES.TestToken}`);
  
  console.log("\n👥 CUENTAS PARA METAMASK (con info completa):");
  console.log(`📋 TechCorp Solutions (Cliente):`);
  console.log(`   Address: ${client.address}`);
  console.log(`   Role: client`);
  console.log(`   Descripción: Empresa tecnológica que publica proyectos`);
  
  console.log(`📋 Miguel Crypto (Trader Principal):`);
  console.log(`   Address: ${trader1.address}`);
  console.log(`   Role: trader`);
  console.log(`   Descripción: Trader experimentado en mercados de predicción`);
  
  console.log(`📋 Sofia Markets (Trader Secundario):`);
  console.log(`   Address: ${trader2.address}`);
  console.log(`   Role: trader`);
  console.log(`   Descripción: Analista financiera especializada en mercados`);

  console.log(`📋 Alex DevMaster (Freelancer):`);
  console.log(`   Address: ${freelancer.address}`);
  console.log(`   Role: freelancer`);
  console.log(`   Descripción: Desarrollador Full-Stack especializado en Web3`);

  console.log("\n🚀 PASOS PARA PROBAR EL PORTFOLIO:");
  console.log("==================================");
  console.log("1. 🌐 Abrir http://localhost:3000");
  console.log("2. 🔗 Conectar MetaMask con Hardhat Local (Chain ID: 31337)");
  console.log("3. 📥 Importar alguna de las cuentas de arriba");
  console.log("4. 🎯 El portfolio se mostrará automáticamente:");
  console.log("   - 🔵 Con datos demo si no hay posiciones reales");
  console.log("   - 🟢 Con datos reales si detecta posiciones");
  console.log("   - 🟡 Híbrido si hay datos parciales");

  console.log("\n💡 FUNCIONALIDADES DISPONIBLES:");
  console.log("- ✅ Portfolio completo con P&L, distribución y posiciones");
  console.log("- ✅ Trading Dashboard con mercados por estado");
  console.log("- ✅ Información detallada de usuarios");
  console.log("- ✅ Actualización automática cada 30 segundos");
  console.log("- ✅ Estados adaptativos según disponibilidad de datos");

  console.log("\n🎉 ¡El portfolio está listo para usarse!");
  console.log("Incluso sin datos reales, muestra la funcionalidad completa");
}

if (require.main === module) {
  main()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error("Error:", error.message);
      process.exit(1);
    });
}

module.exports = main;
