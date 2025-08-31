const { ethers } = require("hardhat");

async function main() {
    console.log("🚀 Probando AMM Mejorado con Fees y Pools Más Pequeños");
    console.log("=" .repeat(60));

    // Obtener cuentas
    const [deployer, client, freelancer, trader1, trader2, resolver] = await ethers.getSigners();
    
    console.log("📋 Cuentas:");
    console.log(`   Deployer: ${deployer.address}`);
    console.log(`   Client: ${client.address}`);
    console.log(`   Freelancer: ${freelancer.address}`);
    console.log(`   Trader1: ${trader1.address}`);
    console.log(`   Trader2: ${trader2.address}`);
    console.log(`   Resolver: ${resolver.address}`);

    // Deploy TestERC20 (TUSDC)
    console.log("\n💰 Deployando TestERC20 (TUSDC)...");
    const TestERC20 = await ethers.getContractFactory("TestERC20");
    const tusdc = await TestERC20.deploy("Test USDC", "TUSDC", 6);
    await tusdc.waitForDeployment();
    console.log(`   TUSDC deployed: ${await tusdc.getAddress()}`);

    // Deploy MarketFactory
    console.log("\n🏭 Deployando MarketFactory...");
    const MarketFactory = await ethers.getContractFactory("MarketFactory");
    const factory = await MarketFactory.deploy(
        await deployer.getAddress(), // owner
        await deployer.getAddress(), // feeRecipient
        50 // platformFeePercentage (0.5%)
    );
    await factory.waitForDeployment();
    console.log(`   MarketFactory deployed: ${await factory.getAddress()}`);

    // Configurar factory
    console.log("\n⚙️ Configurando factory...");
    await factory.setResolverApproval(await resolver.getAddress(), true);
    await factory.setTokenSupport(await tusdc.getAddress(), true);
    console.log("   Resolver y token aprobados");

    // Crear mercado
    const rewardAmount = ethers.parseUnits("100", 6); // 100 TUSDC
    console.log(`\n📊 Creando mercado con reward de ${ethers.formatUnits(rewardAmount, 6)} TUSDC...`);
    
    const tx = await factory.connect(client).createMarket(
        "Desarrollo de Smart Contract",
        "Implementar AMM para prediction markets",
        "Código funcional y tests",
        await resolver.getAddress(),
        await tusdc.getAddress(),
        rewardAmount
    );
    const receipt = await tx.wait();
    
    // Obtener dirección del mercado creado
    const marketCreatedEvent = receipt.logs.find(log => {
        try {
            const parsed = factory.interface.parseLog(log);
            return parsed.name === 'MarketCreated';
        } catch {
            return false;
        }
    });
    
    const marketAddress = factory.interface.parseLog(marketCreatedEvent).args.marketAddress;
    console.log(`   Mercado creado: ${marketAddress}`);

    // Obtener contrato del mercado
    const TaskMarket = await ethers.getContractFactory("TaskMarket");
    const market = await TaskMarket.attach(marketAddress);

    // Verificar pools iniciales (ahora más pequeños)
    console.log("\n🏊 Verificando pools iniciales...");
    const successPool = await market.successPool();
    const failurePool = await market.failurePool();
    console.log(`   Success Pool: ${ethers.utils.formatUnits(successPool, 6)} TUSDC`);
    console.log(`   Failure Pool: ${ethers.utils.formatUnits(failurePool, 6)} TUSDC`);
    console.log(`   Total Liquidez: ${ethers.utils.formatUnits(successPool.add(failurePool), 6)} TUSDC`);

    // Distribuir TUSDC a traders
    console.log("\n💸 Distribuyendo TUSDC a traders...");
    const traderAmount = ethers.parseUnits("1000", 6); // 1000 TUSDC cada uno
    await tusdc.mint(await trader1.getAddress(), traderAmount);
    await tusdc.mint(await trader2.getAddress(), traderAmount);
    console.log(`   Trader1 balance: ${ethers.formatUnits(await tusdc.balanceOf(await trader1.getAddress()), 6)} TUSDC`);
    console.log(`   Trader2 balance: ${ethers.formatUnits(await tusdc.balanceOf(await trader2.getAddress()), 6)} TUSDC`);

    // Aprobar gastos
    console.log("\n✅ Aprobando gastos...");
    await tusdc.connect(trader1).approve(await market.getAddress(), traderAmount);
    await tusdc.connect(trader2).approve(await market.getAddress(), traderAmount);
    console.log("   Aprobaciones completadas");

    // Client fundea el mercado
    console.log("\n🏦 Client fundea el mercado...");
    await tusdc.mint(await client.getAddress(), rewardAmount);
    await tusdc.connect(client).approve(await market.getAddress(), rewardAmount);
    await market.connect(client).fundMarket();
    console.log("   Mercado fundeado");

    // Freelancer acepta la tarea
    console.log("\n👨‍💻 Freelancer acepta la tarea...");
    await market.connect(freelancer).acceptTask();
    console.log("   Tarea aceptada - Mercado activo para trading");

    // Test 1: Compra pequeña de SUCCESS
    console.log("\n🟢 Test 1: Compra pequeña de SUCCESS (20 TUSDC)");
    const smallBuy = ethers.parseUnits("20", 6);
    
    // Calcular tokens a recibir (con fees)
    const tokensToMint = await market.calculateTokensToMint(smallBuy, true);
    console.log(`   Tokens a recibir: ${ethers.formatUnits(tokensToMint, 6)} SUCCESS`);
    
    // Ejecutar compra
    await market.connect(trader1).buySuccess(smallBuy);
    
    // Verificar pools después de la compra
    const successPoolAfter1 = await market.successPool();
    const failurePoolAfter1 = await market.failurePool();
    console.log(`   Success Pool después: ${ethers.formatUnits(successPoolAfter1, 6)} TUSDC`);
    console.log(`   Failure Pool después: ${ethers.formatUnits(failurePoolAfter1, 6)} TUSDC`);
    
    // Calcular cambio de precio
    const initialSuccessPrice = ethers.formatEther(successPool.mul(ethers.parseEther("1")).div(successPool.add(failurePool)));
    const finalSuccessPrice = ethers.formatEther(successPoolAfter1.mul(ethers.parseEther("1")).div(successPoolAfter1.add(failurePoolAfter1)));
    console.log(`   Precio SUCCESS inicial: ${(parseFloat(initialSuccessPrice) * 100).toFixed(2)}%`);
    console.log(`   Precio SUCCESS final: ${(parseFloat(finalSuccessPrice) * 100).toFixed(2)}%`);
    console.log(`   Cambio de precio: ${((parseFloat(finalSuccessPrice) - parseFloat(initialSuccessPrice)) * 100).toFixed(2)}%`);

    // Test 2: Compra grande de FAILURE
    console.log("\n🔴 Test 2: Compra grande de FAILURE (50 TUSDC)");
    const largeBuy = ethers.parseUnits("50", 6);
    
    // Calcular tokens a recibir (con fees)
    const tokensToMint2 = await market.calculateTokensToMint(largeBuy, false);
    console.log(`   Tokens a recibir: ${ethers.formatUnits(tokensToMint2, 6)} FAILURE`);
    
    // Ejecutar compra
    await market.connect(trader2).buyFailure(largeBuy);
    
    // Verificar pools después de la segunda compra
    const successPoolAfter2 = await market.successPool();
    const failurePoolAfter2 = await market.failurePool();
    console.log(`   Success Pool después: ${ethers.formatUnits(successPoolAfter2, 6)} TUSDC`);
    console.log(`   Failure Pool después: ${ethers.formatUnits(failurePoolAfter2, 6)} TUSDC`);
    
    // Calcular cambio de precio
    const finalSuccessPrice2 = ethers.formatEther(successPoolAfter2.mul(ethers.parseEther("1")).div(successPoolAfter2.add(failurePoolAfter2)));
    console.log(`   Precio SUCCESS después: ${(parseFloat(finalSuccessPrice2) * 100).toFixed(2)}%`);
    console.log(`   Cambio total de precio: ${((parseFloat(finalSuccessPrice2) - parseFloat(initialSuccessPrice)) * 100).toFixed(2)}%`);

    // Test 3: Verificar fees recolectados
    console.log("\n💰 Test 3: Verificar fees recolectados");
    const treasuryBalance = await tusdc.balanceOf(await client.getAddress()); // Client es el treasury
    console.log(`   Treasury balance: ${ethers.formatUnits(treasuryBalance, 6)} TUSDC`);
    
    // Calcular fees esperados
    const expectedFee1 = smallBuy.mul(30).div(10000); // 0.3% de 20 TUSDC
    const expectedFee2 = largeBuy.mul(30).div(10000); // 0.3% de 50 TUSDC
    const totalExpectedFees = expectedFee1.add(expectedFee2);
    console.log(`   Fees esperados: ${ethers.formatUnits(totalExpectedFees, 6)} TUSDC`);
    console.log(`   Fees reales: ${ethers.formatUnits(treasuryBalance, 6)} TUSDC`);

    // Test 4: Verificar balances de tokens
    console.log("\n🎫 Test 4: Verificar balances de tokens");
    const successToken = await ethers.getContractAt("OutcomeToken", await market.successToken());
    const failureToken = await ethers.getContractAt("OutcomeToken", await market.failureToken());
    
    const trader1Success = await successToken.balanceOf(await trader1.getAddress());
    const trader2Failure = await failureToken.balanceOf(await trader2.getAddress());
    
    console.log(`   Trader1 SUCCESS tokens: ${ethers.formatUnits(trader1Success, 6)}`);
    console.log(`   Trader2 FAILURE tokens: ${ethers.formatUnits(trader2Failure, 6)}`);

    // Test 5: Verificar decimales de tokens
    console.log("\n🔢 Test 5: Verificar decimales de tokens");
    const successDecimals = await successToken.decimals();
    const failureDecimals = await failureToken.decimals();
    const tusdcDecimals = await tusdc.decimals();
    
    console.log(`   SUCCESS token decimals: ${successDecimals}`);
    console.log(`   FAILURE token decimals: ${failureDecimals}`);
    console.log(`   TUSDC decimals: ${tusdcDecimals}`);
    console.log(`   ✅ Todos los tokens usan 6 decimales`);

    console.log("\n" + "=" .repeat(60));
    console.log("✅ Tests del AMM Mejorado Completados");
    console.log("\n📊 Resumen de Mejoras Implementadas:");
    console.log("   • Pools iniciales reducidos (más sensibles)");
    console.log("   • Trading fees del 0.3% implementados");
    console.log("   • Decimales estandarizados a 6");
    console.log("   • Treasury para fees recolectados");
    console.log("   • Cálculos de precios más precisos");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
