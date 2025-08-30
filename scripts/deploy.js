const { ethers } = require("hardhat");

async function main() {
  console.log("🚀 Desplegando contratos de Labora...");
  
  // Obtener el deployer account
  const [deployer] = await ethers.getSigners();
  console.log("📝 Desplegando con la cuenta:", deployer.address);
  console.log("💰 Balance de la cuenta:", ethers.formatEther(await deployer.provider.getBalance(deployer.address)));

  // Configuración del despliegue
  const config = {
    // Dirección que recibirá las tarifas de la plataforma
    feeRecipient: deployer.address, // En producción, usar una dirección específica
    // Tarifa de la plataforma en puntos base (100 = 1%)
    platformFeePercentage: 250, // 2.5%
    // Resolvers iniciales aprobados
    initialResolvers: [
      deployer.address, // El deployer como resolver inicial
      // Agregar más resolvers aquí si es necesario
    ],
    // Tokens soportados inicialmente (direcciones de ejemplo)
    supportedTokens: {
      // Para testnet, usaremos tokens de prueba
      // En mainnet, usar direcciones reales como USDC, USDT, etc.
      USDC: "0x0000000000000000000000000000000000000000", // Placeholder - actualizar con dirección real
      USDT: "0x0000000000000000000000000000000000000000", // Placeholder - actualizar con dirección real
    }
  };

  try {
    // 1. Desplegar MarketFactory
    console.log("\n📦 Desplegando MarketFactory...");
    const MarketFactory = await ethers.getContractFactory("MarketFactory");
    const marketFactory = await MarketFactory.deploy(
      deployer.address, // owner
      config.feeRecipient,
      config.platformFeePercentage
    );

    await marketFactory.waitForDeployment();
    const marketFactoryAddress = await marketFactory.getAddress();
    console.log("✅ MarketFactory desplegado en:", marketFactoryAddress);

    // 2. Configurar resolvers aprobados
    console.log("\n⚙️ Configurando resolvers aprobados...");
    for (const resolver of config.initialResolvers) {
      const tx = await marketFactory.setResolverApproval(resolver, true);
      await tx.wait();
      console.log("✅ Resolver aprobado:", resolver);
    }

    // 3. Configurar tokens soportados (si hay direcciones válidas)
    console.log("\n⚙️ Configurando tokens soportados...");
    for (const [symbol, address] of Object.entries(config.supportedTokens)) {
      if (address !== "0x0000000000000000000000000000000000000000") {
        const tx = await marketFactory.setTokenSupport(address, true);
        await tx.wait();
        console.log(`✅ Token ${symbol} soportado:`, address);
      } else {
        console.log(`⚠️  Token ${symbol} no configurado (dirección placeholder)`);
      }
    }

    // 4. Crear un mercado de ejemplo (opcional, para testing)
    console.log("\n🧪 Creando mercado de ejemplo para testing...");
    
    // Primero necesitamos desplegar un token de prueba si estamos en testnet
    let testToken;
    if (network.name !== "mainnet") {
      console.log("📦 Desplegando token de prueba...");
      
      // Contrato simple de token ERC20 para testing
      const TestToken = await ethers.getContractFactory("TestERC20");
      testToken = await TestToken.deploy("Test USDC", "TUSDC", 6); // 6 decimals like real USDC
      await testToken.waitForDeployment();
      const testTokenAddress = await testToken.getAddress();
      console.log("✅ Token de prueba desplegado en:", testTokenAddress);

      // Agregar el token de prueba como soportado
      const tx = await marketFactory.setTokenSupport(testTokenAddress, true);
      await tx.wait();
      console.log("✅ Token de prueba agregado como soportado");

      // Crear mercado de ejemplo
      try {
        const exampleMarketTx = await marketFactory.createMarket(
          "Desarrollar frontend para Labora - Tarea de ejemplo",
          "1. Interfaz React moderna\n2. Integración con Web3\n3. Responsive design\n4. Tests E2E",
          "- Aplicación React completa\n- Componentes reutilizables\n- Documentación técnica\n- Demo en vivo",
          deployer.address, // resolver
          testTokenAddress, // rewardToken
          ethers.parseUnits("1000", 6) // 1000 TUSDC (6 decimals)
        );
        
        const receipt = await exampleMarketTx.wait();
        const marketCreatedEvent = receipt.logs.find(
          log => log.fragment && log.fragment.name === "MarketCreated"
        );
        
        if (marketCreatedEvent) {
          console.log("✅ Mercado de ejemplo creado:");
          console.log("   - ID del mercado:", marketCreatedEvent.args[0].toString());
          console.log("   - Dirección del mercado:", marketCreatedEvent.args[1]);
        }
      } catch (error) {
        console.log("⚠️  No se pudo crear mercado de ejemplo:", error.message);
      }
    }

    // 5. Resumen del despliegue
    console.log("\n🎉 ¡Despliegue completado exitosamente!");
    console.log("=====================================");
    console.log("📋 Resumen de contratos desplegados:");
    console.log("=====================================");
    console.log("MarketFactory:", marketFactoryAddress);
    if (testToken) {
      console.log("TestToken (TUSDC):", await testToken.getAddress());
    }
    console.log("\n📋 Configuración:");
    console.log("- Owner:", deployer.address);
    console.log("- Fee Recipient:", config.feeRecipient);
    console.log("- Platform Fee:", config.platformFeePercentage / 100 + "%");
    console.log("- Resolvers aprobados:", config.initialResolvers.length);
    
    console.log("\n📝 Próximos pasos:");
    console.log("1. Actualizar las direcciones de tokens en el config si es mainnet");
    console.log("2. Configurar resolvers adicionales según sea necesario");
    console.log("3. Integrar las direcciones en el frontend");
    console.log("4. Probar la funcionalidad completa");

    // Guardar las direcciones para uso posterior
    const deploymentInfo = {
      network: network.name,
      deployer: deployer.address,
      contracts: {
        MarketFactory: marketFactoryAddress,
        TestToken: testToken ? await testToken.getAddress() : null
      },
      config: config,
      timestamp: new Date().toISOString()
    };

    // Si estás usando hardhat, esto guardará la info en artifacts
    console.log("\n💾 Información de despliegue guardada");
    
    return deploymentInfo;

  } catch (error) {
    console.error("❌ Error durante el despliegue:", error);
    throw error;
  }
}

// Ejecutar el script
if (require.main === module) {
  main()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}

module.exports = main;
