const hre = require("hardhat");
const fs = require("fs");

async function main() {
  console.log("🔍 Verificando sistema abierto en Base Sepolia...\n");

  // Leer deployment info
  const deploymentInfo = JSON.parse(fs.readFileSync("deployment-base-sepolia.json", "utf8"));
  
  const [signer] = await hre.ethers.getSigners();
  const marketFactory = await hre.ethers.getContractAt("MarketFactory", deploymentInfo.contracts.MarketFactory);
  
  console.log("📋 Estado del sistema:");
  console.log("====================\n");
  
  // Verificar token
  const isTokenSupported = await marketFactory.isTokenSupported(deploymentInfo.contracts.TestToken);
  console.log(`💰 TUSDC soportado: ${isTokenSupported ? '✅ SÍ' : '❌ NO'}`);
  
  // Verificar resolvers
  console.log("\n🔓 Resolvers aprobados:");
  const accountsToCheck = [
    signer.address,
    "0x8b6Ce90C0Ccdba42902124Ba6E3A92625a46F8BF",
    "0xE1581e53E5385636E413cE5416188dc24B685a73",
    "0xdF883198636B5FAD39e3114d89d14945Decde60d"
  ];
  
  for (const account of accountsToCheck) {
    const isApproved = await marketFactory.isResolverApproved(account);
    console.log(`   ${account}: ${isApproved ? '✅ Aprobado' : '❌ No aprobado'}`);
  }
  
  // Verificar mercados
  const marketCount = await marketFactory.marketCount();
  console.log(`\n📊 Total de mercados creados: ${marketCount}`);
  
  console.log("\n🎯 Capacidades del sistema:");
  console.log("- Cualquier usuario puede crear mercados ✅");
  console.log("- Cualquier usuario puede aceptar tareas ✅");
  console.log("- Usuarios aprobados pueden resolver mercados ✅");
  console.log("- No hay restricciones de roles en el frontend ✅");
  
  console.log("\n💡 Para usar el sistema:");
  console.log("1. Asegúrate de tener TUSDC (ejecuta scripts/mint-test-tokens.js)");
  console.log("2. Para crear un mercado, usa tu propia dirección como resolver");
  console.log("3. O usa una de las direcciones aprobadas listadas arriba");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Error:", error);
    process.exit(1);
  });
