// Configuración de la aplicación Labora
export const CONFIG = {
    // Direcciones de contratos (actualizar con las direcciones reales)
    CONTRACTS: {
      MarketFactory: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
      TestToken: "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0",
    },
  
    // Configuración de red
    NETWORK: {
      chainId: 31337, // Hardhat local network
      hexChainId: "0x7A69", // 31337 en hexadecimal
      name: "Hardhat Local",
      rpcUrl: "http://127.0.0.1:8545",
    },
  
    // Configuración de tokens
    TOKENS: {
      TUSDC: {
        address: "0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0",
        symbol: "TUSDC",
        decimals: 6,
        name: "Test USDC",
      },
    },
  }
  
  // Cuentas de prueba de Hardhat con claves privadas para referencia
  // NOTA: Estas son cuentas de prueba públicas - NUNCA usar en producción
  export const TEST_ACCOUNTS = [
    {
      address: "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266",
      privateKey: "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80",
      role: "deployer",
    },
    {
      address: "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
      privateKey: "0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d",
      role: "client",
    },
    {
      address: "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC",
      privateKey: "0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a",
      role: "freelancer",
    },
    {
      address: "0x90F79bf6EB2c4f870365E785982E1f101E93b906",
      privateKey: "0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6",
      role: "resolver",
    },
    {
      address: "0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65",
      privateKey: "0x47e179ec197488593b187f80a00eb0da91f1b9d0b13f8733639f19c30a34926a",
      role: "trader",
    },
    {
      address: "0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc",
      privateKey: "0x8b3a350cf5c34c9194ca85829a2df0ec3153be0318b5e2d3348e872092edffba",
      role: "trader",
    },
  ]
  
  // Función helper para agregar la red Hardhat a MetaMask
  export const HARDHAT_NETWORK_PARAMS = {
    chainId: CONFIG.NETWORK.hexChainId,
    chainName: CONFIG.NETWORK.name,
    nativeCurrency: {
      name: "ETH",
      symbol: "ETH",
      decimals: 18,
    },
    rpcUrls: [CONFIG.NETWORK.rpcUrl],
    blockExplorerUrls: null,
  }
  