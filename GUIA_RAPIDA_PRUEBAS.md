# 🚀 GUÍA RÁPIDA PARA PROBAR LABORA

## ✅ ESTADO ACTUAL
- **✅ Contratos desplegados** con algoritmo AMM mejorado
- **✅ Sistema completamente funcional** con todas las características
- **✅ Nodo Hardhat funcionando** en `http://127.0.0.1:8545`
- **✅ Frontend ejecutándose** en `http://localhost:3000`

## 🚀 PASO 1: INICIAR EL SISTEMA

### Terminal 1: Nodo Hardhat
```bash
npx hardhat node
```

### Terminal 2: Desplegar Contratos
```bash
npx hardhat run scripts/deploy.js --network localhost
```

### Terminal 3: Frontend
```bash
cd frontend
npm start
```

## 🧪 PASO 2: PRUEBAS AUTOMÁTICAS

### Prueba Completa del Sistema
```bash
npx hardhat run scripts/test-complete-flow.js --network localhost
```

### Simulación Multi-Usuario
```bash
npx hardhat run scripts/multi-user-simulation.js --network localhost
```

### Prueba de P&L
```bash
npx hardhat run scripts/test-pnl.js --network localhost
```

## 🌐 PASO 3: PROBAR FRONTEND

### Acceso
- **URL**: http://localhost:3000
- **Red**: Hardhat Local (Chain ID: 31337)

### Cuentas de Prueba Disponibles
| Rol | Dirección | Clave Privada |
|-----|-----------|---------------|
| **CLIENT** | `0x7099...79C8` | `0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d` |
| **FREELANCER** | `0x3C44...93BC` | `0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a` |
| **RESOLVER** | `0x90F7...b906` | `0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6` |
| **BIG-TRADER** | `0x15d3...6A65` | `0x47e179ec197488593b187f80a00eb0da91f1b9d0b13f8733639f19c30a34926a` |
| **SMALL-TRADER** | `0x976E...0aa9` | `0x8b3a350cf5c34c9194ca85829a2df0ec3153be0318b5e2d3348e872092edffba` |

## 🎯 PASO 4: FLUJO DE PRUEBA MANUAL

### 1. Crear Mercado
1. Selecciona cuenta **CLIENT**
2. Llena el formulario con:
   - Descripción: "Desarrollar API REST completa"
   - Requisitos: "1. Endpoints CRUD\n2. Autenticación JWT\n3. Tests unitarios"
   - Entregables: "- Código fuente\n- Documentación\n- Demo funcional"
   - Recompensa: 2000 TUSDC
   - Resolver: Selecciona RESOLVER
3. Haz clic en "Crear Mercado"
4. Haz clic en "Financiar Mercado"

### 2. Aceptar Tarea
1. Cambia a cuenta **FREELANCER**
2. Haz clic en "Aceptar Tarea"

### 3. Trading
1. Cambia a cualquier cuenta
2. Compra tokens SUCCESS (ej: 500 TUSDC)
3. Observa cómo cambian los precios
4. Compra tokens FAILURE (ej: 300 TUSDC)
5. Ve tu posición activa con P&L

### 4. Entregar Trabajo
1. Cambia a cuenta **FREELANCER**
2. Haz clic en "Entregar Trabajo"
3. Proporciona URL: "https://github.com/mi-proyecto/api-rest"

### 5. Resolver Mercado
1. Cambia a cuenta **RESOLVER**
2. Revisa requisitos vs entregables
3. Haz clic en "Marcar como EXITOSO" o "Marcar como FALLIDO"

### 6. Reclamar Ganancias
1. Cambia a cuenta con tokens ganadores
2. Haz clic en "Reclamar Ganancias"

## 📊 FUNCIONALIDADES VERIFICADAS

### ✅ **Trading Bidireccional**
- Compra de tokens SUCCESS/FAILURE
- Venta de tokens en cualquier momento
- Precios dinámicos actualizados en tiempo real
- P&L calculado automáticamente

### ✅ **Gestión de Trabajo**
- Entrega de trabajo con URL/descripción
- Resolución objetiva basada en criterios
- Pagos automáticos según resultado

### ✅ **Multi-Usuario**
- Múltiples traders actuando simultáneamente
- Balances actualizados en tiempo real
- Historial de trades visible

### ✅ **UI/UX**
- Interfaz intuitiva y responsive
- Notificaciones en tiempo real
- Filtros y búsqueda de mercados
- Portfolio personal con P&L

## 🔧 SOLUCIÓN DE PROBLEMAS

### Si el frontend no carga:
1. Verifica que el nodo Hardhat esté ejecutándose
2. Verifica que los contratos estén desplegados
3. Refresca la página

### Si no aparecen mercados:
1. Ejecuta el script de prueba completa
2. Usa el botón "🔄 Actualizar" en el frontend
3. Verifica la conexión a la red

### Si hay errores de transacción:
1. Verifica que tengas suficientes TUSDC
2. Asegúrate de estar en la red correcta
3. Revisa la consola del navegador (F12)

## 📋 DIRECCIONES DE CONTRATOS

**MarketFactory:** `0x5FbDB2315678afecb367f032d93F642f64180aa3`
**TestToken (TUSDC):** `0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0`

## 🎊 RESULTADOS ESPERADOS

### Prueba Completa:
- ✅ Mercado creado y financiado
- ✅ Trading realizado con ganancias
- ✅ Proyecto resuelto exitosamente
- ✅ Ganancias reclamadas automáticamente

### Simulación Multi-Usuario:
- ✅ 4 traders actuando simultáneamente
- ✅ Precios dinámicos: SUCCESS 51% | FAILURE 48%
- ✅ Ganancias reales para traders inteligentes

**¡El sistema Labora está completamente funcional y listo para demostraciones!** 🎉
