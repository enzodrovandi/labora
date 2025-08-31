# 🦊 **Instrucciones para Conectar MetaMask - Labora**

## ✅ **Estado Actual del Sistema**
- ✅ **Nodo Hardhat**: Ejecutándose en `http://127.0.0.1:8545`
- ✅ **Frontend**: Ejecutándose en `http://localhost:3000`
- ✅ **Contratos**: Desplegados y funcionando
- ✅ **Diseño**: Restaurado al original (sin selección manual de cuentas)

## 🔧 **Configuración de MetaMask**

### **Paso 1: Agregar Red Hardhat Local**
1. **Abre MetaMask** en tu navegador
2. **Ve a Configuración** → **Redes** → **Agregar Red**
3. **Completa estos datos:**
   ```
   Nombre de la red: Hardhat Local
   Nueva URL de RPC: http://127.0.0.1:8545
   ID de cadena: 31337
   Símbolo de moneda: ETH
   URL del explorador de bloques: (dejar vacío)
   ```

### **Paso 2: Importar Cuentas de Prueba (Opcional)**
Para tener tokens TUSDC, importa alguna de estas cuentas:

**CLIENT (10,000 TUSDC):**
```
0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d
```

**FREELANCER (10,000 TUSDC):**
```
0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a
```

**TRADER1 (10,000 TUSDC):**
```
0x47e179ec197488593b187f80a00eb0da91f1b9d0b13f8733639f19c30a34926a
```

**RESOLVER (10,000 TUSDC):**
```
0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6
```

## 🚀 **Cómo Usar la Aplicación**

### **1. Conectar MetaMask**
1. Ve a `http://localhost:3000`
2. Haz clic en **"🔗 Conectar MetaMask"**
3. MetaMask te pedirá:
   - Cambiar a la red Hardhat Local (se hará automáticamente)
   - Autorizar la conexión
4. Una vez conectado, verás tu cuenta y balance

### **2. Cambiar de Rol**
- **Simplemente cambia de cuenta en MetaMask** y la aplicación se actualizará automáticamente
- El sistema detecta el rol basado en la cuenta conectada:
  - **CLIENT**: Puede crear y financiar mercados
  - **FREELANCER**: Puede aceptar tareas y entregar trabajo
  - **RESOLVER**: Puede resolver mercados
  - **TRADER**: Puede hacer trading en mercados activos

### **3. Funcionalidades por Rol**

#### **Como CLIENT:**
- Crear nuevos mercados
- Financiar mercados creados
- Ver el progreso de tus mercados

#### **Como FREELANCER:**
- Aceptar tareas disponibles
- Entregar trabajo completado
- Recibir recompensas por trabajo exitoso

#### **Como TRADER:**
- Comprar tokens SUCCESS/FAILURE
- Ver P&L en tiempo real
- Salir de posiciones
- Reclamar ganancias en mercados resueltos

#### **Como RESOLVER:**
- Evaluar trabajo entregado
- Resolver mercados como exitosos o fallidos
- Mantener la objetividad del sistema

## 🎯 **Características del Nuevo Diseño**

### ✅ **Simplicidad:**
- **Una sola sección de cuenta** (sin selección manual)
- **Conexión directa** con MetaMask
- **Cambio automático** de rol al cambiar cuenta en MetaMask

### ✅ **Funcionalidad:**
- **Detección automática** de red y solicitud de cambio
- **Agregado automático** de red Hardhat si no existe
- **Sincronización** inmediata con cambios de cuenta en MetaMask
- **Balance** actualizado en tiempo real

### ✅ **UX Mejorado:**
- **Instrucciones claras** en pantalla
- **Notificaciones** de estado de conexión
- **Manejo inteligente** de errores
- **Diseño limpio** y enfocado

## 🎉 **¡Sistema Listo!**

La aplicación está completamente funcional con el diseño original restaurado. MetaMask debería conectarse sin problemas y la experiencia de usuario es mucho más fluida.

**¿Problemas?** Revisa la consola del navegador (F12) para logs detallados.

