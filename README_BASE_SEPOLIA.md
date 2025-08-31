# 🚀 Labora - Sistema Abierto en Base Sepolia

## 📋 Descripción

Labora es una plataforma de freelance que utiliza **futarquía** y **mercados de predicción** para el descubrimiento de precios. Esta versión está completamente configurada para **Base Sepolia** con un sistema abierto sin restricciones de roles.

## ✨ Características Principales

### 🔓 Sistema Abierto
- **No hay restricciones de roles** en el frontend
- **Cualquier usuario** puede crear mercados
- **Cualquier usuario** puede aceptar tareas
- **Usuarios aprobados** pueden resolver mercados

### 🎯 Funcionalidades
- ✅ **Creación de mercados** de predicción
- ✅ **Trading** de tokens SUCCESS/FAILURE
- ✅ **Sistema de recompensas** automático
- ✅ **Portfolio** con P&L en tiempo real
- ✅ **Dashboard** de trading profesional
- ✅ **Gestión completa** de proyectos freelance

## 🏗️ Arquitectura

### Contratos Inteligentes
- **`MarketFactory.sol`** - Factory para crear mercados
- **`TaskMarket.sol`** - Contrato principal de cada mercado
- **`OutcomeToken.sol`** - Tokens SUCCESS/FAILURE
- **`TestERC20.sol`** - Token TUSDC para recompensas

### Frontend
- **Next.js 14** con TypeScript
- **Tailwind CSS** para estilos
- **Ethers.js** para interacción blockchain
- **Componentes modulares** y reutilizables

## 🚀 Despliegue en Base Sepolia

### Contratos Desplegados
```
🏭 MarketFactory: 0xAE32411201628Eab3f98BAB739b392730D1bd876
💰 TUSDC: 0x1159457d854749ad1A99Fc56836dA4CB8a78948b
```

### Red Configurada
```
🌐 Red: Base Sepolia
🔗 Chain ID: 84532
📡 RPC URL: https://sepolia.base.org
🔍 Explorer: https://sepolia.basescan.org
```

## 🛠️ Instalación y Configuración

### 1. Clonar el repositorio
```bash
git clone https://github.com/enzodrovandi/labora.git
cd labora
git checkout feature/base-sepolia-open-system
```

### 2. Instalar dependencias
```bash
npm install
cd frontend && npm install
```

### 3. Configurar variables de entorno
```bash
# Crear archivo .env
cp .env.example .env

# Editar .env con tus valores
PRIVATE_KEY=tu_clave_privada_aqui
BASE_SEPOLIA_RPC_URL=https://sepolia.base.org
```

### 4. Configurar MetaMask
- **Red**: Base Sepolia
- **Chain ID**: 84532
- **RPC URL**: https://sepolia.base.org

## 🎮 Cómo Usar

### Crear un Mercado
1. Conecta tu wallet en Base Sepolia
2. Asegúrate de tener TUSDC
3. Usa tu dirección como resolver o una aprobada
4. Completa los campos y crea el mercado

### Participar en Trading
1. Ve a cualquier mercado activo
2. Compra tokens SUCCESS o FAILURE
3. Monitorea tu portfolio en tiempo real

### Resolver Mercados
1. Solo el resolver designado puede resolver
2. Debe ser una dirección aprobada
3. Determina si el proyecto fue exitoso

## 📊 Scripts Útiles

### Deployment y Configuración
```bash
# Desplegar contratos
npx hardhat run scripts/deploy-base-sepolia.js --network baseSepolia

# Mintear tokens de prueba
npx hardhat run scripts/mint-test-tokens.js --network baseSepolia

# Aprobar resolvers
npx hardhat run scripts/approve-all-resolvers.js --network baseSepolia

# Verificar sistema
npx hardhat run scripts/verify-open-system.js --network baseSepolia
```

### Testing y Verificación
```bash
# Verificar deployment
npx hardhat run scripts/verify-deployment.js --network baseSepolia

# Crear mercado de prueba
npx hardhat run scripts/create-first-market.js --network baseSepolia

# Distribuir tokens
npx hardhat run scripts/distribute-tokens.js --network baseSepolia
```

## 🔗 Recursos

- **Faucet ETH**: https://faucet.quicknode.com/base/sepolia
- **Block Explorer**: https://sepolia.basescan.org
- **Documentación Base**: https://docs.base.org/
- **GitHub**: https://github.com/enzodrovandi/labora

## 📝 Documentación Adicional

- **`SISTEMA_ABIERTO_BASE_SEPOLIA.md`** - Guía completa del sistema abierto
- **`DEPLOY_BASE_SEPOLIA.md`** - Instrucciones de deployment
- **`GUIA_COMPLETA_FINAL.md`** - Documentación técnica completa

## 🤝 Contribuir

1. Fork el repositorio
2. Crea un branch para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push al branch (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## 📄 Licencia

Este proyecto está bajo la Licencia MIT - ver el archivo [LICENSE](LICENSE) para detalles.

## 🎉 Agradecimientos

- **Base** por proporcionar la infraestructura L2
- **Hardhat** por las herramientas de desarrollo
- **Ethers.js** por la librería de interacción blockchain
- **Next.js** por el framework de frontend

---

**¡Disfruta usando Labora sin restricciones!** 🚀
