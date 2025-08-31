"use client"

import { useState, useEffect } from "react"
import { ethers } from "ethers"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import {
  Wallet,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Users,
  Briefcase,
  Target,
  ExternalLink,
  Copy,
  CheckCircle,
  Clock,
  AlertCircle,
} from "lucide-react"
import { CONFIG, TEST_ACCOUNTS } from "@/lib/config"
import MarketFactoryABI from "@/lib/abis/MarketFactory.json"
import TaskMarketABI from "@/lib/abis/TaskMarket.json"
import TestERC20ABI from "@/lib/abis/TestERC20.json"

interface Market {
  id: number
  address: string
  client: string
  resolver: string
  description: string
  requirements: string
  deliverables: string
  rewardAmount: string
  state: number
  successPrice: number
  failurePrice: number
  successBalance?: string
  failureBalance?: string
  successPotentialValue?: string
  failurePotentialValue?: string
  totalInvested?: string
  currentValue?: string
  pnl?: string
  pnlPercentage?: string
}

declare global {
  interface Window {
    ethereum?: any
  }
}

export default function LaboraApp() {
  const [provider, setProvider] = useState<ethers.BrowserProvider | null>(null)
  const [signer, setSigner] = useState<ethers.JsonRpcSigner | null>(null)
  const [account, setAccount] = useState<string>("")
  const [balance, setBalance] = useState<string>("0")
  const [markets, setMarkets] = useState<Market[]>([])
  const [loading, setLoading] = useState(false)
  const [isConnected, setIsConnected] = useState(false)
  const [networkCorrect, setNetworkCorrect] = useState(false)

  const [newMarketForm, setNewMarketForm] = useState({
    description: "",
    requirements: "",
    deliverables: "",
    rewardAmount: "",
    resolver: "",
  })

  useEffect(() => {
    checkIfWalletIsConnected()
  }, [])

  const checkIfWalletIsConnected = async () => {
    try {
      if (window.ethereum) {
        const accounts = await window.ethereum.request({ method: "eth_accounts" })
        if (accounts.length > 0) {
          await connectWallet()
        }
      }
    } catch (error) {
      console.error("Error verificando wallet:", error)
    }
  }

  const connectWallet = async () => {
    try {
      if (!window.ethereum) {
        alert("Por favor instala MetaMask para usar esta aplicación")
        return
      }

      setLoading(true)

      const accounts = await window.ethereum.request({
        method: "eth_requestAccounts",
      })

      if (accounts.length === 0) {
        throw new Error("No se seleccionó ninguna cuenta")
      }

      const web3Provider = new ethers.BrowserProvider(window.ethereum)
      const web3Signer = await web3Provider.getSigner()
      const address = await web3Signer.getAddress()

      setProvider(web3Provider)
      setSigner(web3Signer)
      setAccount(address)
      setIsConnected(true)

      await checkAndSwitchNetwork()
      await updateBalance(address)
      await loadMarkets()
    } catch (error: any) {
      console.error("Error conectando wallet:", error)
      alert("Error conectando con MetaMask: " + (error?.message || "Error desconocido"))
    }
    setLoading(false)
  }

  const checkAndSwitchNetwork = async () => {
    try {
      if (!window.ethereum) return

      const chainId = await window.ethereum.request({ method: "eth_chainId" })
      const targetChainId = "0x7A69"

      if (chainId !== targetChainId) {
        try {
          await window.ethereum.request({
            method: "wallet_switchEthereumChain",
            params: [{ chainId: targetChainId }],
          })
          setNetworkCorrect(true)
        } catch (switchError: any) {
          if (switchError.code === 4902) {
            try {
              await window.ethereum.request({
                method: "wallet_addEthereumChain",
                params: [
                  {
                    chainId: targetChainId,
                    chainName: "Hardhat Local",
                    nativeCurrency: {
                      name: "ETH",
                      symbol: "ETH",
                      decimals: 18,
                    },
                    rpcUrls: ["http://127.0.0.1:8545"],
                    blockExplorerUrls: null,
                  },
                ],
              })
              setNetworkCorrect(true)
            } catch (addError) {
              console.error("Error agregando red:", addError)
              alert("Por favor cambia manualmente a la red Hardhat Local en MetaMask")
            }
          }
        }
      } else {
        setNetworkCorrect(true)
      }
    } catch (error) {
      console.error("Error verificando red:", error)
    }
  }

  const updateBalance = async (address: string) => {
    try {
      if (!provider) return

      const tokenContract = new ethers.Contract(CONFIG.TOKENS.TUSDC.address, TestERC20ABI.abi, provider)
      const balance = await tokenContract.balanceOf(address)
      setBalance(ethers.formatUnits(balance, 6))
    } catch (error) {
      console.error("Error obteniendo balance:", error)
    }
  }

  const loadMarkets = async () => {
    if (!provider) return

    try {
      const marketFactory = new ethers.Contract(CONFIG.CONTRACTS.MarketFactory, MarketFactoryABI.abi, provider)

      const marketCount = await marketFactory.marketCount()
      const newMarkets: Market[] = []

      for (let i = 0; i < marketCount; i++) {
        const marketInfo = await marketFactory.getMarketInfo(i)
        const taskMarket = new ethers.Contract(marketInfo.marketAddress, TaskMarketABI.abi, provider)

        const state = await taskMarket.currentState()
        const successPrice = await taskMarket.getSuccessPrice()
        const failurePrice = await taskMarket.getFailurePrice()
        const requirements = await taskMarket.requirements()
        const deliverables = await taskMarket.deliverables()
        const marketResolver = await taskMarket.resolver()

        let successBalance = "0"
        let failureBalance = "0"
        let successPotentialValue = "0"
        let failurePotentialValue = "0"
        let totalInvested = "0"
        let currentValue = "0"
        let pnl = "0"
        let pnlPercentage = "0"

        if (account && state === 1) {
          try {
            const successToken = await taskMarket.successToken()
            const failureToken = await taskMarket.failureToken()

            const SuccessTokenContract = new ethers.Contract(
              successToken,
              ["function balanceOf(address) view returns (uint256)"],
              provider,
            )
            const FailureTokenContract = new ethers.Contract(
              failureToken,
              ["function balanceOf(address) view returns (uint256)"],
              provider,
            )

            const successBal = await SuccessTokenContract.balanceOf(account)
            const failureBal = await FailureTokenContract.balanceOf(account)

            successBalance = ethers.formatUnits(successBal, 18)
            failureBalance = ethers.formatUnits(failureBal, 18)

            if (Number(successBalance) > 0) {
              const sellPrice = await taskMarket.calculateTokenSellPrice(ethers.parseUnits(successBalance, 18), true)
              successPotentialValue = ethers.formatUnits(sellPrice, 6)
            }

            if (Number(failureBalance) > 0) {
              const sellPrice = await taskMarket.calculateTokenSellPrice(ethers.parseUnits(failureBalance, 18), false)
              failurePotentialValue = ethers.formatUnits(sellPrice, 6)
            }

            if (Number(successBalance) > 0 || Number(failureBalance) > 0) {
              const successValue = Number(successPotentialValue)
              const failureValue = Number(failurePotentialValue)
              currentValue = (successValue + failureValue).toFixed(2)

              const avgSuccessPrice = 50
              const avgFailurePrice = 50
              const successCost = (Number(successBalance) * avgSuccessPrice) / 100
              const failureCost = (Number(failureBalance) * avgFailurePrice) / 100
              totalInvested = (successCost + failureCost).toFixed(2)

              const pnlValue = Number(currentValue) - Number(totalInvested)
              pnl = pnlValue.toFixed(2)
              pnlPercentage = Number(totalInvested) > 0 ? ((pnlValue / Number(totalInvested)) * 100).toFixed(1) : "0"
            }
          } catch (error) {
            console.error("Error obteniendo balances:", error)
          }
        }

        newMarkets.push({
          id: i,
          address: marketInfo.marketAddress,
          client: marketInfo.client,
          resolver: marketResolver,
          description: marketInfo.description,
          requirements,
          deliverables,
          rewardAmount: ethers.formatUnits(marketInfo.rewardAmount, 6),
          state: Number(state),
          successPrice: Number(successPrice),
          failurePrice: Number(failurePrice),
          successBalance,
          failureBalance,
          successPotentialValue,
          failurePotentialValue,
          totalInvested,
          currentValue,
          pnl,
          pnlPercentage,
        })
      }

      setMarkets(newMarkets)
    } catch (error) {
      console.error("Error cargando mercados:", error)
    }
  }

  const getStateText = (state: number) => {
    const states = ["Abierto", "En Progreso", "Entregado", "Resuelto"]
    return states[state] || "Desconocido"
  }

  const getStateIcon = (state: number) => {
    switch (state) {
      case 0:
        return <Target className="h-4 w-4" />
      case 1:
        return <Clock className="h-4 w-4" />
      case 2:
        return <AlertCircle className="h-4 w-4" />
      case 3:
        return <CheckCircle className="h-4 w-4" />
      default:
        return <Target className="h-4 w-4" />
    }
  }

  const getStateColor = (state: number) => {
    switch (state) {
      case 0:
        return "bg-blue-500"
      case 1:
        return "bg-yellow-500"
      case 2:
        return "bg-orange-500"
      case 3:
        return "bg-green-500"
      default:
        return "bg-gray-500"
    }
  }

  const getAccountRole = (address: string) => {
    const account = TEST_ACCOUNTS.find((acc) => acc.address.toLowerCase() === address.toLowerCase())
    return account?.role || "trader"
  }

  const createMarket = async () => {
    if (!signer || !newMarketForm.description || !newMarketForm.rewardAmount || !newMarketForm.resolver) {
      alert("Por favor completa todos los campos")
      return
    }

    setLoading(true)
    try {
      const marketFactory = new ethers.Contract(CONFIG.CONTRACTS.MarketFactory, MarketFactoryABI.abi, signer)

      const rewardAmount = ethers.parseUnits(newMarketForm.rewardAmount, 6)

      const tx = await marketFactory.createMarket(
        newMarketForm.description,
        newMarketForm.requirements,
        newMarketForm.deliverables,
        newMarketForm.resolver,
        CONFIG.TOKENS.TUSDC.address,
        rewardAmount,
      )

      await tx.wait()
      alert("¡Mercado creado exitosamente!")

      setNewMarketForm({ description: "", requirements: "", deliverables: "", rewardAmount: "", resolver: "" })
      loadMarkets()
    } catch (error: any) {
      console.error("Error creando mercado:", error)
      alert("Error al crear mercado: " + (error?.message || "Error desconocido"))
    }
    setLoading(false)
  }

  const getTestTokens = async () => {
    if (!signer || !account) return

    setLoading(true)
    try {
      const tokenContract = new ethers.Contract(CONFIG.TOKENS.TUSDC.address, TestERC20ABI.abi, signer)

      const mintAmount = ethers.parseUnits("10000", 6)
      const tx = await tokenContract.mint(account, mintAmount)
      await tx.wait()

      alert("¡10,000 TUSDC tokens de prueba obtenidos!")
      await updateBalance(account)
    } catch (error: any) {
      console.error("Error obteniendo tokens de prueba:", error)
      alert("Error obteniendo tokens: " + (error?.message || "Error desconocido"))
    }
    setLoading(false)
  }

  const buyTokens = async (marketAddress: string, isSuccess: boolean, amount: string) => {
    if (!signer || !amount) return

    setLoading(true)
    try {
      const taskMarket = new ethers.Contract(marketAddress, TaskMarketABI.abi, signer)
      const amountToSpend = ethers.parseUnits(amount, 6)

      const tokenContract = new ethers.Contract(CONFIG.TOKENS.TUSDC.address, TestERC20ABI.abi, signer)

      const approveTx = await tokenContract.approve(marketAddress, amountToSpend)
      await approveTx.wait()

      const tx = isSuccess ? await taskMarket.buySuccess(amountToSpend) : await taskMarket.buyFailure(amountToSpend)
      await tx.wait()

      alert(`¡Tokens ${isSuccess ? "SUCCESS" : "FAILURE"} comprados exitosamente!`)

      await updateBalance(account)
      setTimeout(() => {
        loadMarkets()
      }, 1000)
    } catch (error: any) {
      console.error("Error comprando tokens:", error)
      alert(`Error al comprar tokens: ${error?.message || error}`)
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen gradient-bg">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <Target className="h-8 w-8 text-accent" />
              <div>
                <h1 className="text-xl font-bold text-balance">Labora</h1>
                <p className="text-xs text-muted-foreground">Freelance Prediction Market</p>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            {isConnected && (
              <div className="flex items-center space-x-2 text-sm">
                <Badge variant="outline" className="font-mono">
                  {balance} TUSDC
                </Badge>
                <Badge variant={networkCorrect ? "default" : "destructive"}>
                  {networkCorrect ? "Hardhat Local" : "Wrong Network"}
                </Badge>
              </div>
            )}

            {!isConnected ? (
              <Button onClick={connectWallet} disabled={loading} className="gap-2">
                <Wallet className="h-4 w-4" />
                {loading ? "Conectando..." : "Conectar Wallet"}
              </Button>
            ) : (
              <Button
                variant="outline"
                onClick={() => {
                  setProvider(null)
                  setSigner(null)
                  setAccount("")
                  setBalance("0")
                  setIsConnected(false)
                  setNetworkCorrect(false)
                  setMarkets([])
                }}
              >
                Desconectar
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="container py-8 space-y-8">
        {!isConnected ? (
          <div className="flex items-center justify-center min-h-[60vh]">
            <Card className="w-full max-w-md glass-card">
              <CardHeader className="text-center">
                <CardTitle className="text-2xl">Bienvenido a Labora</CardTitle>
                <CardDescription>Don't set prices. Let the market discover them.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button onClick={connectWallet} disabled={loading} className="w-full gap-2">
                  <Wallet className="h-4 w-4" />
                  {loading ? "Conectando..." : "Conectar MetaMask"}
                </Button>

                {!window.ethereum && (
                  <div className="text-center">
                    <p className="text-sm text-muted-foreground mb-2">MetaMask no detectado</p>
                    <Button variant="outline" size="sm" asChild>
                      <a href="https://metamask.io/download/" target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="h-4 w-4 mr-2" />
                        Instalar MetaMask
                      </a>
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        ) : (
          <>
            {/* Account Info */}
            <Card className="glass-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-green-500" />
                  Wallet Conectada
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Cuenta</Label>
                    <div className="flex items-center gap-2">
                      <code className="text-sm font-mono">
                        {account.slice(0, 6)}...{account.slice(-4)}
                      </code>
                      <Button size="sm" variant="ghost" onClick={() => navigator.clipboard.writeText(account)}>
                        <Copy className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Rol</Label>
                    <Badge variant="secondary">{getAccountRole(account)}</Badge>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Balance</Label>
                    <div className="flex items-center gap-2">
                      <DollarSign className="h-4 w-4 text-green-500" />
                      <span className="font-mono">{balance} TUSDC</span>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Red</Label>
                    <Badge variant={networkCorrect ? "default" : "destructive"}>
                      {networkCorrect ? "Hardhat Local" : "Red incorrecta"}
                    </Badge>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button onClick={getTestTokens} disabled={loading} variant="outline" size="sm">
                    <DollarSign className="h-4 w-4 mr-2" />
                    Obtener Tokens de Prueba
                  </Button>
                  <Button onClick={loadMarkets} disabled={loading} variant="outline" size="sm">
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Actualizar Mercados
                  </Button>
                </div>
              </CardContent>
            </Card>

            {!networkCorrect && (
              <Card className="border-destructive">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-2 text-destructive">
                    <AlertCircle className="h-5 w-5" />
                    <span>Por favor cambia a la red Hardhat Local</span>
                    <Button onClick={checkAndSwitchNetwork} size="sm" variant="destructive">
                      Cambiar Red
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {networkCorrect && (
              <>
                {/* Create Market Form */}
                {getAccountRole(account) === "client" && (
                  <Card className="glass-card">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Briefcase className="h-5 w-5" />
                        Crear Nuevo Mercado
                      </CardTitle>
                      <CardDescription>Crea un mercado de predicción para tu proyecto freelance</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="description">Descripción de la tarea</Label>
                        <Input
                          id="description"
                          placeholder="Ej: Desarrollar una landing page moderna para startup"
                          value={newMarketForm.description}
                          onChange={(e) => setNewMarketForm({ ...newMarketForm, description: e.target.value })}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="requirements">Requisitos de aceptación</Label>
                        <Textarea
                          id="requirements"
                          placeholder="Especifica los criterios que debe cumplir el trabajo..."
                          value={newMarketForm.requirements}
                          onChange={(e) => setNewMarketForm({ ...newMarketForm, requirements: e.target.value })}
                          rows={3}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="deliverables">Entregables esperados</Label>
                        <Textarea
                          id="deliverables"
                          placeholder="Lista los entregables específicos..."
                          value={newMarketForm.deliverables}
                          onChange={(e) => setNewMarketForm({ ...newMarketForm, deliverables: e.target.value })}
                          rows={3}
                        />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="reward">Recompensa (TUSDC)</Label>
                          <Input
                            id="reward"
                            type="number"
                            placeholder="1000"
                            value={newMarketForm.rewardAmount}
                            onChange={(e) => setNewMarketForm({ ...newMarketForm, rewardAmount: e.target.value })}
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="resolver">Resolver</Label>
                          <Select
                            value={newMarketForm.resolver}
                            onValueChange={(value) => setNewMarketForm({ ...newMarketForm, resolver: value })}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Seleccionar resolver" />
                            </SelectTrigger>
                            <SelectContent>
                              {TEST_ACCOUNTS.filter((acc) => acc.role === "resolver").map((acc) => (
                                <SelectItem key={acc.address} value={acc.address}>
                                  {acc.role.toUpperCase()} - {acc.address.slice(0, 6)}...{acc.address.slice(-4)}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <Button onClick={createMarket} disabled={loading} className="w-full">
                        {loading ? "Creando..." : "Crear Mercado"}
                      </Button>
                    </CardContent>
                  </Card>
                )}

                {/* Markets Grid */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-2xl font-bold flex items-center gap-2">
                      <TrendingUp className="h-6 w-6" />
                      Mercados Activos
                    </h2>
                    <Badge variant="outline" className="gap-1">
                      <Users className="h-3 w-3" />
                      {markets.length} mercados
                    </Badge>
                  </div>

                  {markets.length === 0 ? (
                    <Card className="glass-card">
                      <CardContent className="pt-6 text-center">
                        <Target className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                        <p className="text-muted-foreground">No hay mercados disponibles</p>
                      </CardContent>
                    </Card>
                  ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {markets.map((market) => (
                        <Card key={market.id} className="glass-card hover:shadow-lg transition-all duration-300">
                          <CardHeader>
                            <div className="flex items-start justify-between">
                              <div className="space-y-1">
                                <CardTitle className="text-lg text-balance">{market.description}</CardTitle>
                                <div className="flex items-center gap-2">
                                  <Badge
                                    variant="outline"
                                    className={`gap-1 ${getStateColor(market.state)} text-white`}
                                  >
                                    {getStateIcon(market.state)}
                                    {getStateText(market.state)}
                                  </Badge>
                                  <Badge variant="secondary">ID: {market.id}</Badge>
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="text-2xl font-bold text-foreground">{market.rewardAmount}</div>
                                <div className="text-xs text-foreground">{CONFIG.TOKENS.TUSDC.symbol}</div>
                              </div>
                            </div>
                          </CardHeader>

                          <CardContent className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                              <div className="text-center p-3 rounded-lg success-gradient text-white">
                                <div className="flex items-center justify-center gap-1 mb-1">
                                  <TrendingUp className="h-4 w-4" />
                                  <span className="font-semibold">SUCCESS</span>
                                </div>
                                <div className="text-2xl font-bold">{market.successPrice}%</div>
                              </div>
                              <div className="text-center p-3 rounded-lg failure-gradient text-white">
                                <div className="flex items-center justify-center gap-1 mb-1">
                                  <TrendingDown className="h-4 w-4" />
                                  <span className="font-semibold">FAILURE</span>
                                </div>
                                <div className="text-2xl font-bold">{market.failurePrice}%</div>
                              </div>
                            </div>

                            {market.requirements && (
                              <div className="space-y-2">
                                <Label className="text-sm font-semibold">Requisitos</Label>
                                <p className="text-sm text-muted-foreground bg-muted p-3 rounded-md">
                                  {market.requirements}
                                </p>
                              </div>
                            )}

                            {market.deliverables && (
                              <div className="space-y-2">
                                <Label className="text-sm font-semibold">Entregables</Label>
                                <p className="text-sm text-muted-foreground bg-muted p-3 rounded-md">
                                  {market.deliverables}
                                </p>
                              </div>
                            )}

                            {/* Position Summary */}
                            {market.state === 1 &&
                              (Number(market.successBalance) > 0 || Number(market.failureBalance) > 0) && (
                                <Card className="bg-muted/50">
                                  <CardHeader className="pb-3">
                                    <CardTitle className="text-sm flex items-center gap-2">
                                      <Target className="h-4 w-4" />
                                      Mi Posición Activa
                                    </CardTitle>
                                  </CardHeader>
                                  <CardContent className="space-y-3">
                                    <div className="grid grid-cols-3 gap-2 text-center">
                                      <div>
                                        <div className="text-xs text-muted-foreground">Invertido</div>
                                        <div className="font-semibold">{market.totalInvested} TUSDC</div>
                                      </div>
                                      <div>
                                        <div className="text-xs text-muted-foreground">Valor Actual</div>
                                        <div className="font-semibold">{market.currentValue} TUSDC</div>
                                      </div>
                                      <div>
                                        <div className="text-xs text-muted-foreground">P&L</div>
                                        <div
                                          className={`font-semibold ${Number(market.pnl) >= 0 ? "text-green-600" : "text-red-600"}`}
                                        >
                                          {Number(market.pnl) >= 0 ? "+" : ""}
                                          {market.pnl} TUSDC
                                        </div>
                                      </div>
                                    </div>

                                    {Number(market.successBalance) > 0 && (
                                      <div className="flex justify-between items-center p-2 bg-green-50 rounded">
                                        <span className="text-sm">
                                          SUCCESS: {Number(market.successBalance).toFixed(2)} tokens
                                        </span>
                                        <span className="text-sm font-semibold">
                                          {market.successPotentialValue} TUSDC
                                        </span>
                                      </div>
                                    )}

                                    {Number(market.failureBalance) > 0 && (
                                      <div className="flex justify-between items-center p-2 bg-red-50 rounded">
                                        <span className="text-sm">
                                          FAILURE: {Number(market.failureBalance).toFixed(2)} tokens
                                        </span>
                                        <span className="text-sm font-semibold">
                                          {market.failurePotentialValue} TUSDC
                                        </span>
                                      </div>
                                    )}
                                  </CardContent>
                                </Card>
                              )}

                            <Separator />

                            {/* Actions */}
                            <div className="space-y-2">
                              {market.state === 1 && (
                                <div className="grid grid-cols-2 gap-2">
                                  <Button
                                    onClick={() => {
                                      const amount = prompt("Cantidad a invertir en SUCCESS (TUSDC):")
                                      if (amount) buyTokens(market.address, true, amount)
                                    }}
                                    disabled={loading}
                                    className="gap-2"
                                    variant="outline"
                                  >
                                    <TrendingUp className="h-4 w-4" />
                                    Comprar SUCCESS
                                  </Button>
                                  <Button
                                    onClick={() => {
                                      const amount = prompt("Cantidad a invertir en FAILURE (TUSDC):")
                                      if (amount) buyTokens(market.address, false, amount)
                                    }}
                                    disabled={loading}
                                    className="gap-2"
                                    variant="outline"
                                  >
                                    <TrendingDown className="h-4 w-4" />
                                    Comprar FAILURE
                                  </Button>
                                </div>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </>
        )}
      </main>
    </div>
  )
}
