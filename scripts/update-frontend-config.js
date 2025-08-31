const fs = require('fs');
const path = require('path');

async function main() {
  console.log("📝 Actualizando configuración del frontend...");

  // Leer el archivo de deployment
  let deploymentInfo;
  try {
    deploymentInfo = JSON.parse(fs.readFileSync('deployment-base-sepolia.json', 'utf8'));
  } catch (error) {
    console.error("❌ No se encontró deployment-base-sepolia.json");
    console.error("Ejecuta primero: npx hardhat run scripts/deploy-base-sepolia.js --network baseSepolia");
    return;
  }

  // Leer el archivo de configuración del frontend
  const configPath = path.join(__dirname, '../frontend/lib/config.ts');
  let configContent = fs.readFileSync(configPath, 'utf8');

  // Actualizar las direcciones de los contratos
  configContent = configContent.replace(
    /MarketFactory: "0x[a-fA-F0-9]{40}"/,
    `MarketFactory: "${deploymentInfo.contracts.MarketFactory}"`
  );
  
  configContent = configContent.replace(
    /TestToken: "0x[a-fA-F0-9]{40}"/,
    `TestToken: "${deploymentInfo.contracts.TestToken}"`
  );

  // También actualizar en la sección de TOKENS
  configContent = configContent.replace(
    /address: "0x[a-fA-F0-9]{40}",\s*\/\/\s*En TOKENS.TUSDC/,
    `address: "${deploymentInfo.contracts.TestToken}", // En TOKENS.TUSDC`
  );

  // Si no encuentra el comentario, intentar sin él
  configContent = configContent.replace(
    /TUSDC: {\s*address: "0x[a-fA-F0-9]{40}"/,
    `TUSDC: {\n        address: "${deploymentInfo.contracts.TestToken}"`
  );

  // Escribir el archivo actualizado
  fs.writeFileSync(configPath, configContent);

  console.log("✅ Configuración actualizada!");
  console.log("\n📋 Contratos actualizados:");
  console.log(`   MarketFactory: ${deploymentInfo.contracts.MarketFactory}`);
  console.log(`   TestToken: ${deploymentInfo.contracts.TestToken}`);
  console.log("\n🎉 El frontend ahora está configurado para Base Sepolia!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Error:", error);
    process.exit(1);
  });
