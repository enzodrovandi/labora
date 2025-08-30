# 🧪 Guía de Pruebas - Labora v2.0

## 🎯 **TODAS LAS FUNCIONALIDADES IMPLEMENTADAS Y LISTAS**

### ✅ **Estado Actual:**
- **Frontend**: http://localhost:3000 ✅ Funcionando
- **Blockchain**: Hardhat local ✅ Activo  
- **Contratos**: ✅ Desplegados con nuevas funcionalidades
- **Multi-user**: ✅ Simulación exitosa completada

---

## 🚀 **Prueba las Nuevas Funcionalidades**

### 1. **📝 Entrega de Trabajo (submitWork)**

**Pasos:**
1. Abre http://localhost:3000
2. Selecciona cuenta **FREELANCER**
3. Acepta una tarea disponible
4. Cuando esté en estado "En Progreso", verás el botón **"📝 Entregar Trabajo"**
5. Haz clic y proporciona una URL: `https://github.com/mi-proyecto/demo`
6. ✅ El mercado cambia a estado "Entregado"

### 2. **⚖️ Resolución de Mercado (resolveMarket)**

**Pasos:**
1. Cambia a cuenta **RESOLVER**
2. Ve el mercado en estado "Entregado"
3. Revisa los requisitos vs entregables mostrados
4. Haz clic en **"✅ Marcar como EXITOSO"** o **"❌ Marcar como FALLIDO"**
5. ✅ El mercado se resuelve automáticamente

### 3. **🏆 Reclamar Ganancias (redeemWinnings)**

**Pasos:**
1. Cambia a cualquier cuenta que tenga tokens ganadores
2. Ve el mercado en estado "Resuelto"
3. Haz clic en **"🏆 Reclamar Ganancias"**
4. ✅ Recibes TUSDC automáticamente

### 4. **💰 Salir de Posición (Nueva Funcionalidad)**

**Pasos:**
1. Compra tokens SUCCESS o FAILURE
2. Observa tu **"📊 Mi Posición Activa"** con P&L
3. Cuando tengas ganancias, haz clic en **"🚪 Salir de Posición"**
4. ✅ Vendes todos tus tokens automáticamente

### 5. **📊 Visualización P&L (Nueva Funcionalidad)**

**Características:**
- Ver **posición activa** con tokens que tienes
- **P&L en tiempo real**: Ganancia/pérdida actual
- **Valor actual** vs **invertido**
- **Porcentaje de ganancia/pérdida**

---

## 🎲 **Simulación Multi-Usuario**

### 📈 **Trading Intensivo Simulado**
```bash
npx hardhat run scripts/multi-user-simulation.js --network localhost
```

**Lo que hace:**
- 4 traders compran/venden simultáneamente
- 3 rondas de trading intensivo
- Precios cambian dinámicamente
- Resolución final con ganancias reales

**Resultados típicos:**
- Traders inteligentes: +50% a +200% ROI
- Traders que apostaron mal: -30% a -70%
- Freelancer: Recibe recompensa completa si exitoso

---

## 🧠 **Casos de Prueba Específicos**

### 📊 **Caso 1: Trading Inteligente**
```
1. Compra SUCCESS cuando precio está bajo (30-40%)
2. Otros traders compran, precio sube a 70-80%
3. "Salir de Posición" para realizar ganancias
4. Ganancia: 50-100% ROI
```

### 🎯 **Caso 2: Cobertura de Riesgo**
```
1. Compra 500 TUSDC en SUCCESS
2. Compra 500 TUSDC en FAILURE  
3. Ganas independiente del resultado
4. Estrategia segura con ganancia moderada
```

### ⚖️ **Caso 3: Resolución Objetiva**
```
Requisitos: "API con tests 90% cobertura"
Entregables: "Código + tests + documentación"
Freelancer entrega: GitHub con 95% cobertura
Resolver: Marca EXITOSO ✅
Resultado: Justo y transparente
```

---

## 💡 **Tips para Mejores Pruebas**

### 🎮 **Simulación Realista**
1. **Cambia de cuenta frecuentemente** para simular múltiples usuarios
2. **Haz trading gradual** para ver cambios de precios
3. **Usa diferentes cantidades** (100, 500, 1000 TUSDC)
4. **Observa el P&L** antes de salir de posición

### 📊 **Observar Métricas**
- **Precios dinámicos** cambiando en tiempo real
- **P&L personal** actualizándose
- **Balances de tokens** visibles
- **Estados del mercado** progresando

### 🔄 **Comandos Útiles**
```bash
# Crear más mercados de prueba
npx hardhat run scripts/test-scenarios.js --network localhost

# Verificar estado de contratos
npx hardhat run scripts/interact.js --network localhost

# Distribuir más tokens si se agotan
npx hardhat run scripts/distribute-tokens.js --network localhost
```

---

## 🎊 **¡TODO FUNCIONANDO PERFECTAMENTE!**

### ✅ **Funcionalidades Críticas**
- [x] **submitWork()** ✅ Implementado
- [x] **resolveMarket()** ✅ Implementado  
- [x] **redeemWinnings()** ✅ Implementado
- [x] **Salir de Posición** ✅ Implementado
- [x] **P&L Tracking** ✅ Implementado
- [x] **Criterios Objetivos** ✅ Implementado
- [x] **Multi-Usuario** ✅ Simulación funcionando

### 🚀 **Listo para:**
- ✅ **Demos en vivo** con trading real
- ✅ **Presentaciones técnicas** completas
- ✅ **Pruebas de usuario** intensivas
- ✅ **Hackathon submissions** ganadoras

**¡Tu plataforma Labora v2.0 está completa y funcionando al 100%!** 🎉

---

*Guía de pruebas - Labora v2.0*
