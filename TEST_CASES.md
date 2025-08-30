# 🧪 Guía de Casos de Prueba - Labora

## 🌐 **Acceso al Frontend**
1. Abre tu navegador en: **http://localhost:3000**
2. Deberías ver la interfaz de Labora con el título "🔮 Labora - Mercado de Predicción Freelance"

## 🎭 **Casos de Prueba por Rol**

### 👤 **CLIENTE** (`0x7099...79C8`)

#### ✅ **Caso 1: Ver mercados existentes**
- Selecciona el rol "CLIENT"
- Deberías ver 5 mercados ya creados
- Verifica que tu balance sea ~50,000 TUSDC

#### ✅ **Caso 2: Crear nuevo mercado**
1. Completa el formulario:
   - **Descripción**: "Desarrollar bot de Discord para comunidad"
   - **Recompensa**: "1200"
   - **Resolver**: Selecciona "RESOLVER - 0x90F7...b906"
2. Haz clic en "Crear Mercado"
3. Espera la transacción
4. El nuevo mercado debería aparecer en la lista

#### ✅ **Caso 3: Financiar mercado**
- Busca un mercado que hayas creado en estado "Abierto"
- Haz clic en "💸 Financiar Mercado"
- El estado debería cambiar y permitir que freelancers lo acepten

---

### 👷 **FREELANCER** (`0x3C44...93BC`)

#### ✅ **Caso 4: Explorar tareas disponibles**
- Selecciona el rol "FREELANCER"
- Ve los mercados disponibles
- Identifica cuáles están en estado "Abierto" (pueden aceptarse)

#### ✅ **Caso 5: Aceptar nueva tarea**
- Busca un mercado financiado en estado "Abierto"
- Haz clic en "👷 Aceptar Tarea"
- El estado debería cambiar a "En Progreso"
- Ahora aparecerán opciones de trading

---

### 📈 **TRADER** (Cualquier cuenta)

#### ✅ **Caso 6: Trading de SUCCESS tokens**
- Selecciona cualquier rol (CLIENT, FREELANCER, etc.)
- Busca un mercado en estado "En Progreso"
- Haz clic en "📈 Comprar SUCCESS"
- Ingresa cantidad: "100"
- Observa cómo cambian los precios después de la transacción

#### ✅ **Caso 7: Trading de FAILURE tokens**
- En el mismo mercado
- Haz clic en "📉 Comprar FAILURE"
- Ingresa cantidad: "50"
- Los precios deberían ajustarse nuevamente

#### ✅ **Caso 8: Observar dinámicas de precios**
- Cambia entre diferentes cuentas
- Haz múltiples trades en el mismo mercado
- Observa cómo las probabilidades SUCCESS/FAILURE cambian

---

### ⚖️ **RESOLVER** (`0x90F7...b906`)

#### ✅ **Caso 9: Resolver tarea exitosa**
- Selecciona el rol "RESOLVER"
- Busca un mercado en estado "Entregado" (si hay)
- *Nota: Para llegar a este estado, necesitas usar el script de interacción*

#### ✅ **Caso 10: Resolver tarea fallida**
- Similar al caso anterior, pero marcando como fallida

---

## 🔄 **Flujos Completos de Prueba**

### 🎯 **Flujo A: Mercado Exitoso Completo**
1. **Cliente** crea mercado → financía
2. **Freelancer** acepta tarea
3. **Traders** hacen múltiples trades
4. **Resolver** marca como exitoso
5. Verificar que freelancer y traders SUCCESS reciban pagos

### 🎯 **Flujo B: Mercado Fallido**
1. **Cliente** crea mercado → financía  
2. **Freelancer** acepta tarea
3. **Traders** compran tokens FAILURE
4. **Resolver** marca como fallido
5. Verificar que cliente recupere fondos y traders FAILURE ganen

### 🎯 **Flujo C: Mercado de Alta Volatilidad**
1. Usar mercado existente en progreso
2. Alternar entre múltiples cuentas
3. Hacer trades grandes en direcciones opuestas
4. Observar cómo se comportan los precios

---

## 🔍 **Qué Observar**

### 📊 **Indicadores de Éxito**
- ✅ **Precios dinámicos**: Los porcentajes SUCCESS/FAILURE cambian con cada trade
- ✅ **Balances actualizados**: Los saldos TUSDC se actualizan correctamente
- ✅ **Estados de mercado**: Los mercados progresan por los estados correctos
- ✅ **Roles funcionales**: Cada rol puede hacer sus acciones específicas

### 🚨 **Posibles Problemas**
- ❌ **Transacciones fallidas**: Verifica que tengas suficiente balance
- ❌ **Frontend no actualiza**: Usa el botón "🔄 Actualizar"
- ❌ **Contratos no responden**: Verifica que Hardhat esté corriendo

---

## 🛠️ **Comandos de Apoyo**

Si necesitas reiniciar o crear más mercados:

```bash
# Crear más mercados de prueba
npx hardhat run scripts/test-scenarios.js --network localhost

# Distribuir más tokens si se agotan
npx hardhat run scripts/distribute-tokens.js --network localhost

# Verificar estado de contratos
npx hardhat run scripts/interact.js --network localhost
```

---

## 🎉 **Objetivos de las Pruebas**

Al completar estos casos, habrás verificado:

1. ✅ **Creación de mercados** funciona
2. ✅ **Financiamiento** de mercados funciona  
3. ✅ **Aceptación de tareas** funciona
4. ✅ **Trading AMM** funciona con precios dinámicos
5. ✅ **Múltiples roles** pueden interactuar simultáneamente
6. ✅ **Estado de mercados** progresa correctamente
7. ✅ **Interfaz de usuario** es intuitiva y funcional

¡Disfruta probando tu plataforma de freelance descentralizada! 🚀
