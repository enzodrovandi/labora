# 🌐 Sistema Abierto en Base Sepolia

## ✅ Estado Actual

El sistema Labora ahora está configurado para uso **completamente abierto** en Base Sepolia:

- **No hay restricciones de roles** en el frontend
- **Cualquier usuario** puede crear mercados
- **Cualquier usuario** puede aceptar tareas
- **Usuarios aprobados** pueden resolver mercados

### 🔓 Resolvers Aprobados:
- `0x384a2D100fea5b5C37C1f0FeaC747cf6aD953288` ✅ (Tu cuenta principal)
- `0xE1581e53E5385636E413cE5416188dc24B685a73` ✅

## 🚀 Cómo Usar el Sistema

### 1️⃣ Crear un Mercado

Cualquier usuario con TUSDC puede crear un mercado:

1. **Conéctate** con MetaMask en Base Sepolia
2. **Asegúrate** de tener TUSDC (mínimo el monto de recompensa)
3. En la sección "Crear Nuevo Mercado":
   - **Descripción**: Describe tu proyecto
   - **Requisitos**: Define los criterios de aceptación
   - **Entregables**: Lista lo que esperas recibir
   - **Recompensa**: Cantidad de TUSDC a pagar
   - **Resolver**: Usa tu propia dirección o una de las aprobadas:
     - Tu dirección: `0x384a2D100fea5b5C37C1f0FeaC747cf6aD953288`
     - Otra aprobada: `0xE1581e53E5385636E413cE5416188dc24B685a73`

### 2️⃣ Fondear un Mercado

- **Cualquier usuario** puede fondear un mercado no fondeado
- Solo necesitas tener los TUSDC suficientes
- El botón "Fondear Mercado" aparecerá si el mercado no está fondeado

### 3️⃣ Aceptar una Tarea

- **Cualquier usuario** puede aceptar una tarea disponible
- No hay restricción de "rol freelancer"
- Solo puedes aceptar si no hay otro freelancer asignado

### 4️⃣ Entregar Trabajo

- **Solo el usuario que aceptó la tarea** puede entregar
- El botón aparecerá automáticamente para el freelancer asignado

### 5️⃣ Resolver un Mercado

- **Solo el resolver designado** puede resolver
- Debe ser una dirección aprobada en el sistema
- Los botones de resolución solo aparecen para el resolver

### 6️⃣ Trading

- **Todos los usuarios** pueden comprar SUCCESS/FAILURE tokens
- No hay restricciones para el trading
- Solo necesitas TUSDC para participar

## 💡 Ejemplos de Uso

### Ejemplo 1: Ser Cliente y Resolver a la vez

```
1. Creas un mercado con tu propia dirección como resolver
2. Otra persona acepta la tarea
3. Cuando entreguen, tú mismo puedes resolver
```

### Ejemplo 2: Múltiples Roles

```
1. Usuario A: Crea un mercado
2. Usuario B: Lo fondea
3. Usuario C: Acepta la tarea
4. Usuarios D, E, F: Hacen trading
5. Usuario A (si es el resolver): Resuelve el mercado
```

## 🛠️ Comandos Útiles

### Aprobar más resolvers:
```bash
# Edita scripts/approve-all-resolvers.js y agrega direcciones
npx hardhat run scripts/approve-all-resolvers.js --network baseSepolia
```

### Verificar estado del sistema:
```bash
npx hardhat run scripts/verify-open-system.js --network baseSepolia
```

### Mintear más tokens:
```bash
npx hardhat run scripts/mint-test-tokens.js --network baseSepolia
```

## ⚠️ Consideraciones

1. **Resolvers**: Aunque cualquiera puede crear mercados, el resolver debe estar aprobado
2. **Fondeo**: Ten cuidado al fondear mercados de otros, asegúrate de confiar en el proyecto
3. **Gas**: Todas las operaciones requieren ETH para gas en Base Sepolia

## 🎯 Beneficios del Sistema Abierto

- ✅ **Flexibilidad total**: No estás limitado por roles predefinidos
- ✅ **Experimentación**: Puedes probar diferentes estrategias
- ✅ **Colaboración**: Múltiples usuarios pueden participar sin restricciones
- ✅ **Simplicidad**: No necesitas cambiar de cuenta para diferentes acciones

## 🔗 Recursos

- **Faucet ETH**: https://faucet.quicknode.com/base/sepolia
- **Block Explorer**: https://sepolia.basescan.org
- **Contratos**:
  - MarketFactory: `0xAE32411201628Eab3f98BAB739b392730D1bd876`
  - TUSDC: `0x1159457d854749ad1A99Fc56836dA4CB8a78948b`

¡Disfruta usando Labora sin restricciones! 🚀
