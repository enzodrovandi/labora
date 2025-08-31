# 🚀 Guía de Deployment en Base Sepolia

Esta guía te ayudará a deployar el proyecto Labora en Base Sepolia.

## 📋 Prerrequisitos

1. **MetaMask configurado con Base Sepolia**
   - Tu dirección: `0x384a2D100fea5b5C37C1f0FeaC747cf6aD953288`
   - Red Base Sepolia ya agregada

2. **ETH en Base Sepolia**
   - Necesitas ETH para pagar el gas
   - Obtén ETH gratis desde: https://faucet.quicknode.com/base/sepolia
   - O desde: https://www.alchemy.com/faucets/base-sepolia

## 🔧 Configuración

### 1. Crear archivo `.env`

Crea un archivo `.env` en la raíz del proyecto con tu clave privada:

```
BASE_SEPOLIA_RPC_URL=https://sepolia.base.org
PRIVATE_KEY=TU_CLAVE_PRIVADA_AQUI
```

⚠️ **IMPORTANTE**: 
- NUNCA compartas tu clave privada
- No subas el archivo `.env` a Git
- Para obtener tu clave privada desde MetaMask:
  1. Abre MetaMask
  2. Click en los 3 puntos → Detalles de la cuenta
  3. Exportar clave privada

### 2. Instalar dependencias

Si aún no lo has hecho:

```bash
npm install
```

## 🚀 Deployment

### 1. Deployar los contratos

Ejecuta el siguiente comando:

```bash
npx hardhat run scripts/deploy-base-sepolia.js --network baseSepolia
```

Este script:
- ✅ Verificará que estés en Base Sepolia
- ✅ Deployará TestERC20 (TUSDC)
- ✅ Deployará MarketFactory
- ✅ Creará un mercado de prueba
- ✅ Guardará las direcciones en `deployment-base-sepolia.json`

### 2. Mintear tokens de prueba

Una vez deployado, mintea algunos TUSDC para pruebas:

```bash
npx hardhat run scripts/mint-test-tokens.js --network baseSepolia
```

Esto te dará 100,000 TUSDC para usar en la aplicación.

### 3. Actualizar el frontend

Abre `frontend/lib/config.ts` y actualiza las direcciones con las del archivo `deployment-base-sepolia.json`:

```typescript
CONTRACTS: {
  MarketFactory: "DIRECCION_DEL_MARKET_FACTORY",
  TestToken: "DIRECCION_DEL_TEST_TOKEN",
},
```

### 4. Importar TUSDC en MetaMask

1. En MetaMask, ve a "Importar tokens"
2. Ingresa:
   - Dirección del token: (la dirección de TestToken del deployment)
   - Símbolo: TUSDC
   - Decimales: 6

## 🎯 Verificar el deployment

### Opción 1: Usando el explorador

Visita https://sepolia.basescan.org y busca tus contratos por dirección.

### Opción 2: Verificar contratos (opcional)

Si tienes una API key de BaseScan:

```bash
npx hardhat verify --network baseSepolia DIRECCION_DEL_CONTRATO
```

## 🌐 Ejecutar el frontend

```bash
cd frontend
npm install
npm run dev
```

La aplicación debería conectarse automáticamente a Base Sepolia.

## 🔍 Troubleshooting

### Error: Insufficient funds
- Asegúrate de tener ETH en Base Sepolia
- Usa los faucets mencionados arriba

### Error: Invalid chain ID
- Verifica que MetaMask esté en Base Sepolia
- Chain ID correcto: 84532

### Error: Contract not deployed
- Verifica que el deployment haya sido exitoso
- Revisa `deployment-base-sepolia.json`

### Error: Cannot read properties of undefined
- Asegúrate de haber actualizado las direcciones en `frontend/lib/config.ts`

## 📝 Notas adicionales

- Los contratos deployados son para pruebas
- TUSDC es un token de prueba sin valor real
- Puedes crear múltiples mercados desde la aplicación
- Cada mercado requiere tokens TUSDC para participar

## 🎉 ¡Listo!

Tu aplicación Labora ahora está funcionando en Base Sepolia. Puedes:
- Crear nuevos mercados de predicción
- Trading de resultados
- Resolver mercados
- Ver tu portfolio

¿Necesitas ayuda? Revisa los logs del deployment o los scripts en la carpeta `scripts/`.
