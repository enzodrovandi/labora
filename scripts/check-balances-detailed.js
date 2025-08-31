const { ethers } = require("hardhat");

// Direcciones del último despliegue
const ADDRESSES = {
  MarketFactory: "0x0165878A594ca255338adfa4d48449f69242Eb8F",
  TestToken: "0x5FbDB2315678afecb367f032d93F642f64180aa3"
};

// Cuentas de TEST_ACCOUNTS
const TEST_ACCOUNTS = [
  {
    address: "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
    name: "TechCorp Solutions (Cliente)",
    expectedBalance: "50000"
  },
  {
    address: "0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65",
    name: "Miguel Crypto (Trader)",
    expectedBalance: "25000"
  },
  {
    address: "0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc",
    name: "Sofia Markets (Trader)",
    expectedBalance: "25000"
  },
  {
    address: "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC",
    name: "Alex DevMaster (Freelancer)",
    expectedBalance: "10000"
  },
  {
    address: "0x90F79bf6EB2c4f870365E785982E1f101E93b906",
    name: "Dr. Patricia Evaluator (Resolver)",
    expectedBalance: "5000"
  }
];

async function main() {
  console.log("🔍 VERIFICACIÓN DETALLADA DE BALANCES");
  console.log("====================================");
  
  try {
    console.log(`🏭 MarketFactory: ${ADDRESSES.MarketFactory}`);
    console.log(`💰 TestToken: ${ADDRESSES.TestToken}`);
    
    // Verificar que el contrato del token existe
    const tokenCode = await ethers.provider.getCode(ADDRESSES.TestToken);
    if (tokenCode === "0x") {
      console.log("❌ El contrato TestToken no existe en esa dirección");
      return;
    }
    
    console.log("✅ Contrato TestToken encontrado");
    
    // Conectar al token
    const testToken = await ethers.getContractAt("TestERC20", ADDRESSES.TestToken);
    
    console.log("\n📊 Información del Token:");
    try {
      const name = await testToken.name();
      const symbol = await testToken.symbol();
      const decimals = await testToken.decimals();
      const totalSupply = await testToken.totalSupply();
      
      console.log(`   Nombre: ${name}`);
      console.log(`   Símbolo: ${symbol}`);
      console.log(`   Decimales: ${decimals}`);
      console.log(`   Total Supply: ${ethers.formatUnits(totalSupply, decimals)}`);
    } catch (error) {
      console.log(`❌ Error leyendo info del token: ${error.message}`);
    }
    
    console.log("\n👥 VERIFICACIÓN DE BALANCES:");
    console.log("============================");
    
    let totalDistribuido = 0;
    let cuentasConBalance = 0;
    
    for (const account of TEST_ACCOUNTS) {
      try {
        const balance = await testToken.balanceOf(account.address);
        const balanceFormatted = ethers.formatUnits(balance, 6);
        const balanceNumber = Number(balanceFormatted);
        
        console.log(`\n👤 ${account.name}`);
        console.log(`   Address: ${account.address}`);
        console.log(`   Balance RAW: ${balance.toString()}`);
        console.log(`   Balance Formatted: ${balanceFormatted} TUSDC`);
        console.log(`   Esperado: ${account.expectedBalance} TUSDC`);
        
        if (balanceNumber > 0) {
          console.log(`   ✅ TIENE BALANCE`);
          cuentasConBalance++;
          totalDistribuido += balanceNumber;
        } else {
          console.log(`   ❌ SIN BALANCE`);
        }
        
        if (balanceNumber == Number(account.expectedBalance)) {
          console.log(`   ✅ Balance correcto`);
        } else if (balanceNumber > 0) {
          console.log(`   ⚠️ Balance incorrecto (tiene ${balanceFormatted}, esperado ${account.expectedBalance})`);
        }
        
      } catch (error) {
        console.log(`   ❌ Error leyendo balance: ${error.message}`);
      }
    }
    
    console.log(`\n📊 RESUMEN:`);
    console.log(`   Cuentas con balance: ${cuentasConBalance}/${TEST_ACCOUNTS.length}`);
    console.log(`   Total distribuido: ${totalDistribuido} TUSDC`);
    console.log(`   Total esperado: 115000 TUSDC`);
    
    if (cuentasConBalance === 0) {
      console.log(`\n🔧 DIAGNÓSTICO: No hay balances distribuidos`);
      console.log(`   Posibles causas:`);
      console.log(`   1. El script minimal-setup.js no se ejecutó correctamente`);
      console.log(`   2. Los contratos se reiniciaron`);
      console.log(`   3. Problema de conexión con la blockchain`);
      console.log(`\n💡 SOLUCIÓN: Ejecutar distribución manual`);
    } else if (cuentasConBalance < TEST_ACCOUNTS.length) {
      console.log(`\n⚠️ DISTRIBUCIÓN PARCIAL: Solo algunas cuentas tienen balance`);
    } else {
      console.log(`\n✅ DISTRIBUCIÓN COMPLETA: Todas las cuentas tienen balance`);
    }
    
  } catch (error) {
    console.error("❌ Error general:", error);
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
