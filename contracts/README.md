# Labora Smart Contracts

Contratos inteligentes para Labora, una plataforma de freelance que utiliza futarquía y mercados de predicción para el descubrimiento de precios.

## Arquitectura

### Contratos Principales

1. **`OutcomeToken.sol`** - Token ERC20 básico para tokens SUCCESS/FAILURE
2. **`TaskMarket.sol`** - Contrato principal que gestiona tareas individuales con mercado de predicción integrado
3. **`MarketFactory.sol`** - Factory para desplegar y gestionar TaskMarkets
4. **`TestERC20.sol`** - Token de prueba para desarrollo y testing

### Flujo de Funcionamiento

```mermaid
sequenceDiagram
    participant C as Cliente
    participant F as Freelancer
    participant R as Resolver
    participant T as Trader
    participant TM as TaskMarket
    
    C->>TM: 1. Crear mercado
    C->>TM: 2. Financiar mercado
    F->>TM: 3. Aceptar tarea
    T->>TM: 4. Comprar tokens SUCCESS/FAILURE
    F->>TM: 5. Entregar trabajo
    R->>TM: 6. Resolver mercado
    F->>TM: 7. Recibir recompensa (si exitoso)
    T->>TM: 8. Reclamar ganancias
```

## Instalación y Configuración

### 1. Instalar dependencias
```bash
npm install
```

### 2. Configurar variables de entorno
Crea un archivo `.env` basado en `.env.example`:
```bash
# Clave privada para despliegues
PRIVATE_KEY=your_private_key_here

# URLs de RPC
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/your_infura_key
POLYGON_RPC_URL=https://polygon-mainnet.infura.io/v3/your_infura_key

# API Keys para verificación
ETHERSCAN_API_KEY=your_etherscan_api_key
POLYGONSCAN_API_KEY=your_polygonscan_api_key
```

### 3. Compilar contratos
```bash
npm run compile
```

## Despliegue

### Red Local (Hardhat)
```bash
# Iniciar nodo local
npm run node

# En otra terminal, desplegar
npm run deploy:local
```

### Testnets
```bash
# Sepolia
npm run deploy:sepolia

# Polygon
npm run deploy:polygon
```

## Testing e Interacción

### Ejecutar script de interacción
```bash
# Actualizar direcciones en scripts/interact.js
# Luego ejecutar:
npm run interact:local
```

### Funciones de Testing Disponibles

El script de interacción simula un flujo completo:
1. ✅ Creación de mercado
2. ✅ Financiamiento por cliente
3. ✅ Aceptación por freelancer
4. ✅ Trading en mercado de predicción
5. ✅ Entrega de trabajo
6. ✅ Resolución del mercado
7. ✅ Pagos y reclamo de ganancias

## Funcionalidades Principales

### TaskMarket.sol

#### Estados del Mercado
- `Open` - Mercado creado, esperando freelancer
- `WorkInProgress` - Freelancer trabajando en la tarea
- `Submitted` - Trabajo entregado, esperando resolución
- `Resolved` - Mercado resuelto, pagos realizados

#### Funciones Principales
- `fundMarket()` - Cliente financia el mercado
- `acceptTask()` - Freelancer acepta la tarea
- `buySuccess(amount)` - Comprar tokens SUCCESS
- `buyFailure(amount)` - Comprar tokens FAILURE
- `submitWork()` - Freelancer entrega trabajo
- `resolveMarket(success)` - Resolver determina resultado
- `redeemWinnings()` - Reclamar ganancias del trading

#### Precios del Mercado
Los precios se calculan como:
- Precio SUCCESS = `successPool / (successPool + failurePool)`
- Precio FAILURE = `failurePool / (successPool + failurePool)`

### MarketFactory.sol

#### Funciones de Gestión
- `createMarket()` - Crear nuevo TaskMarket
- `getActiveMarkets()` - Obtener mercados activos con paginación
- `setResolverApproval()` - Aprobar/desaprobar resolvers
- `setTokenSupport()` - Agregar soporte para tokens de recompensa

## Consideraciones de Seguridad

1. **Resolvers Aprobados** - Solo resolvers pre-aprobados pueden resolver mercados
2. **Tokens Soportados** - Solo tokens específicamente soportados pueden usarse como recompensa
3. **Validaciones de Estado** - Funciones protegidas por modificadores de estado
4. **Transferencias Seguras** - Uso de transferencias ERC20 seguras
5. **Control de Acceso** - Roles claramente definidos con permisos específicos

## Próximos Pasos

1. **Testing Exhaustivo** - Escribir tests unitarios completos
2. **Auditoría de Seguridad** - Revisar contratos por vulnerabilidades
3. **Optimización de Gas** - Optimizar funciones costosas
4. **Integración Frontend** - Conectar con interfaz de usuario
5. **Documentación API** - Documentar todas las funciones públicas

## Direcciones de Contratos Desplegados

Actualizar después del despliegue:

### Sepolia Testnet
- MarketFactory: `0x...`
- TestToken: `0x...`

### Polygon Mainnet
- MarketFactory: `0x...`

## Soporte

Para dudas o problemas, contactar al equipo de desarrollo de Labora.
