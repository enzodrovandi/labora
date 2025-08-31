const hre = require("hardhat");
const fs = require("fs");

async function main() {
  console.log("🔓 Configurando sistema abierto en Base Sepolia...\n");

  // Leer deployment info
  const deploymentInfo = JSON.parse(fs.readFileSync("deployment-base-sepolia.json", "utf8"));
  
  const [signer] = await hre.ethers.getSigners();
  console.log(`👤 Usando cuenta: ${signer.address}`);
  
  const marketFactory = await hre.ethers.getContractAt("MarketFactory", deploymentInfo.contracts.MarketFactory);
  
  // Lista de direcciones para aprobar como resolvers
  // Puedes agregar más direcciones aquí
  const addresses = [
    signer.address, // Tu cuenta principal
    "0x8b6Ce90C0Ccdba42902124Ba6E3A92625a46F8BF",
    "0xE1581e53E5385636E413cE5416188dc24B685a73",
    "0xdF883198636B5FAD39e3114d89d14945Decde60d",
    // Agrega más direcciones si necesitas
  ];

  console.log("📋 Aprobando resolvers...\n");
  
  for (const address of addresses) {
    try {
      // Verificar si ya está aprobado
      const isApproved = await marketFactory.isResolverApproved(address);
      
      if (!isApproved) {
        console.log(`🔧 Aprobando ${address}...`);
        const tx = await marketFactory.setResolverApproval(address, true);
        await tx.wait();
        console.log(`✅ ${address} aprobado como resolver`);
      } else {
        console.log(`✅ ${address} ya estaba aprobado`);
      }
    } catch (error) {
      console.error(`❌ Error aprobando ${address}:`, error.message);
    }
  }

  // También aprobar el token TUSDC si no está aprobado
  console.log("\n📋 Verificando token TUSDC...");
  const isTokenSupported = await marketFactory.isTokenSupported(deploymentInfo.contracts.TestToken);
  
  if (!isTokenSupported) {
    console.log("🔧 Aprobando TUSDC como token soportado...");
    const tx = await marketFactory.setTokenSupport(deploymentInfo.contracts.TestToken, true);
    await tx.wait();
    console.log("✅ TUSDC aprobado como token de recompensa");
  } else {
    console.log("✅ TUSDC ya estaba aprobado");
  }

  console.log("\n🎉 ¡Sistema configurado para uso abierto!");
  console.log("Ahora cualquier usuario aprobado puede:");
  console.log("- ✅ Crear mercados");
  console.log("- ✅ Aceptar tareas");
  console.log("- ✅ Resolver mercados");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Error:", error);
    process.exit(1);
  });
