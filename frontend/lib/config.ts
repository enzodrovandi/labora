// Configuración de la aplicación Labora
export const CONFIG = {
    // Direcciones de contratos (actualizadas con el último despliegue)
    CONTRACTS: {
      MarketFactory: "0xAE32411201628Eab3f98BAB739b392730D1bd876",
      TestToken: "0x1159457d854749ad1A99Fc56836dA4CB8a78948b",
    },
  
    // Configuración de red
    NETWORK: {
      chainId: 84532, // Base Sepolia
      hexChainId: "0x14A34", // 84532 en hexadecimal
      name: "Base Sepolia",
      rpcUrl: "https://sepolia.base.org",
    },
  
    // Configuración de tokens
    TOKENS: {
      TUSDC: {
        address: "0x1159457d854749ad1A99Fc56836dA4CB8a78948b",
        symbol: "TUSDC",
        decimals: 6,
        name: "Test USDC",
      },
    },
  }
  
  // Cuentas de prueba de Hardhat con información detallada
  // NOTA: Estas son cuentas de prueba públicas - NUNCA usar en producción
  export const TEST_ACCOUNTS = [
    {
      address: "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266",
      privateKey: "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80",
      role: "deployer",
      name: "Administrador",
      bio: "Administrador principal del sistema Labora",
      balance: "1000000" // ETH inicial de Hardhat
    },
    {
      address: "0x70997970C51812dc3A010C7d01b50e0d17dc79C8", 
      privateKey: "0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d",
      role: "client",
      name: "TechCorp Solutions",
      bio: "Empresa tecnológica especializada en soluciones digitales innovadoras",
      balance: "50000" // TUSDC para fondear proyectos
    },
    {
      address: "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC",
      privateKey: "0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a", 
      role: "freelancer",
      name: "Alex DevMaster",
      bio: "Desarrollador Full-Stack con 8+ años de experiencia en Web3 y blockchain",
      balance: "10000" // TUSDC para participar
    },
    {
      address: "0x90F79bf6EB2c4f870365E785982E1f101E93b906",
      privateKey: "0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6",
      role: "resolver", 
      name: "Dr. Patricia Evaluator",
      bio: "Consultora técnica senior especializada en evaluación de proyectos de software",
      balance: "5000" // TUSDC para participar
    },
    {
      address: "0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65",
      privateKey: "0x47e179ec197488593b187f80a00eb0da91f1b9d0b13f8733639f19c30a34926a",
      role: "trader",
      name: "Miguel Crypto", 
      bio: "Trader experimentado en mercados de predicción y DeFi con enfoque en análisis técnico",
      balance: "25000" // TUSDC para trading activo
    },
    {
      address: "0x9965507D1a55bcC2695C58ba16FB37d819B0A4dc",
      privateKey: "0x8b3a350cf5c34c9194ca85829a2df0ec3153be0318b5e2d3348e872092edffba",
      role: "trader",
      name: "Sofia Markets",
      bio: "Analista financiera especializada en mercados emergentes y tecnologías disruptivas", 
      balance: "25000" // TUSDC para trading activo
    },
  ]
  
  // Función helper para agregar Base Sepolia a MetaMask
export const BASE_SEPOLIA_NETWORK_PARAMS = {
  chainId: CONFIG.NETWORK.hexChainId,
  chainName: CONFIG.NETWORK.name,
  nativeCurrency: {
    name: "ETH",
    symbol: "ETH",
    decimals: 18,
  },
  rpcUrls: [CONFIG.NETWORK.rpcUrl],
  blockExplorerUrls: ["https://sepolia.basescan.org"],
}

  // lib/config.ts - agregar nuevas funciones de contrato
export const ENHANCED_TASK_MARKET_ABI = [
    // ... ABI existente +
    "function getUserPositionInfo(address) view returns (tuple, uint256, uint256, uint256, int256, int256)",
    "function getUserTrades(address) view returns (tuple[])",
    "function getUserTradesPaginated(address, uint256, uint256) view returns (tuple[], uint256)",
    "event PositionUpdated(address indexed, uint256, uint256, int256, uint256)"
  ];
  