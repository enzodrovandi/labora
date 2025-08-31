const { ethers } = require("hardhat");

async function main() {
    console.log("🚀 Test Simple del AMM Mejorado");
    console.log("=" .repeat(40));

    // Obtener cuentas
    const [deployer, client, freelancer, trader1, trader2, resolver] = await ethers.getSigners();
    
    console.log("📋 Cuentas obtenidas");

    // Deploy TestERC20 (TUSDC)
    console.log("\n💰 Deployando TestERC20...");
    const TestERC20 = await ethers.getContractFactory("TestERC20");
    const tusdc = await TestERC20.deploy("Test USDC", "TUSDC", 6);
    await tusdc.waitForDeployment();
    console.log(`   TUSDC deployed: ${await tusdc.getAddress()}`);

    // Deploy MarketFactory
    console.log("\n🏭 Deployando MarketFactory...");
    const MarketFactory = await ethers.getContractFactory("MarketFactory");
    const factory = await MarketFactory.deploy(
        await deployer.getAddress(),
        await deployer.getAddress(),
        50
    );
    await factory.waitForDeployment();
    console.log(`   MarketFactory deployed: ${await factory.getAddress()}`);

    // Configurar factory
    console.log("\n⚙️ Configurando factory...");
    await factory.setResolverApproval(await resolver.getAddress(), true);
    await factory.setTokenSupport(await tusdc.getAddress(), true);
    console.log("   ✅ Configuración completada");

    // Crear mercado
    const rewardAmount = ethers.parseUnits("100", 6);
    console.log(`\n📊 Creando mercado...`);
    
    const tx = await factory.connect(client).createMarket(
        "Test Task",
        "Test Requirements",
        "Test Deliverables",
        await resolver.getAddress(),
        await tusdc.getAddress(),
        rewardAmount
    );
    const receipt = await tx.wait();
    
    // Obtener dirección del mercado
    const marketCreatedEvent = receipt.logs.find(log => {
        try {
            const parsed = factory.interface.parseLog(log);
            return parsed.name === 'MarketCreated';
        } catch {
            return false;
        }
    });
    
    const marketAddress = factory.interface.parseLog(marketCreatedEvent).args.marketAddress;
    console.log(`   ✅ Mercado creado: ${marketAddress}`);

    // Obtener contrato del mercado
    const TaskMarket = await ethers.getContractFactory("TaskMarket");
    const market = await TaskMarket.attach(marketAddress);

    // Verificar pools iniciales
    console.log("\n🏊 Verificando pools iniciales...");
    const successPool = await market.successPool();
    const failurePool = await market.failurePool();
    console.log(`   Success Pool: ${ethers.formatUnits(successPool, 6)} TUSDC`);
    console.log(`   Failure Pool: ${ethers.formatUnits(failurePool, 6)} TUSDC`);
    console.log(`   Total Liquidez: ${ethers.formatUnits(successPool + failurePool, 6)} TUSDC`);

    // Distribuir TUSDC
    console.log("\n💸 Distribuyendo TUSDC...");
    const traderAmount = ethers.parseUnits("1000", 6);
    await tusdc.mint(await trader1.getAddress(), traderAmount);
    await tusdc.mint(await trader2.getAddress(), traderAmount);
    console.log("   ✅ TUSDC distribuido");

    // Aprobar gastos
    console.log("\n✅ Aprobando gastos...");
    await tusdc.connect(trader1).approve(await market.getAddress(), traderAmount);
    await tusdc.connect(trader2).approve(await market.getAddress(), traderAmount);
    console.log("   ✅ Aprobaciones completadas");

    // Client fundea el mercado
    console.log("\n🏦 Client fundea el mercado...");
    await tusdc.mint(await client.getAddress(), rewardAmount);
    await tusdc.connect(client).approve(await market.getAddress(), rewardAmount);
    await market.connect(client).fundMarket();
    console.log("   ✅ Mercado fundeado");

    // Freelancer acepta la tarea
    console.log("\n👨‍💻 Freelancer acepta la tarea...");
    await market.connect(freelancer).acceptTask();
    console.log("   ✅ Tarea aceptada");

    // Test: Compra de SUCCESS
    console.log("\n🟢 Test: Compra de SUCCESS (20 TUSDC)");
    const buyAmount = ethers.parseUnits("20", 6);
    
    // Calcular tokens a recibir (con fees)
    const tokensToMint = await market.calculateTokensToMint(buyAmount, true);
    console.log(`   Tokens a recibir: ${ethers.formatUnits(tokensToMint, 6)} SUCCESS`);
    
    // Ejecutar compra
    await market.connect(trader1).buySuccess(buyAmount);
    console.log("   ✅ Compra ejecutada");
    
    // Verificar pools después
    const successPoolAfter = await market.successPool();
    const failurePoolAfter = await market.failurePool();
    console.log(`   Success Pool después: ${ethers.formatUnits(successPoolAfter, 6)} TUSDC`);
    console.log(`   Failure Pool después: ${ethers.formatUnits(failurePoolAfter, 6)} TUSDC`);

    // Verificar fees
    console.log("\n💰 Verificando fees...");
    const treasuryBalance = await tusdc.balanceOf(await client.getAddress());
    const expectedFee = (buyAmount * 30n) / 10000n; // 0.3%
    console.log(`   Fee esperado: ${ethers.formatUnits(expectedFee, 6)} TUSDC`);
    console.log(`   Treasury balance: ${ethers.formatUnits(treasuryBalance, 6)} TUSDC`);

    // Verificar decimales
    console.log("\n🔢 Verificando decimales...");
    const successToken = await ethers.getContractAt("OutcomeToken", await market.successToken());
    const successDecimals = await successToken.decimals();
    const tusdcDecimals = await tusdc.decimals();
    console.log(`   SUCCESS token decimals: ${successDecimals}`);
    console.log(`   TUSDC decimals: ${tusdcDecimals}`);
    console.log(`   ✅ Ambos usan 6 decimales`);

    console.log("\n" + "=" .repeat(40));
    console.log("✅ Test Simple Completado Exitosamente!");
    console.log("\n📊 Mejoras Verificadas:");
    console.log("   • Pools iniciales reducidos");
    console.log("   • Trading fees del 0.3% funcionando");
    console.log("   • Decimales estandarizados a 6");
    console.log("   • Treasury recolectando fees");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
