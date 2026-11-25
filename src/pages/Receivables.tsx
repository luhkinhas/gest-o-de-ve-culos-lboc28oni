import React, { useEffect, useState, useTransition } from 'react'
import {
  BadgeDollarSign,
  ChevronLeft,
  ChevronRight,
  Search,
  MessageCircle,
  FileCheck,
  CheckCircle2,
  Clock,
  Printer,
  Calendar,
  AlertCircle,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { fleetApi } from '@/services/fleet'
import { formatCurrencyBRL, formatDateBR } from '@/lib/formatters'
import type { Receivable, PaymentMethod } from '@/types/fleet'
import { toast } from 'sonner'

export default function ReceivablesPage() {
  const [receivables, setReceivables] = useState<Receivable[]>([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('todos')
  const [weekOffset, setWeekOffset] = useState(0)

  // Modal de Baixa de Pagamento
  const [selectedReceivable, setSelectedReceivable] = useState<Receivable | null>(null)
  const [isPayOpen, setIsPayOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [, startTransition] = useTransition()

  // Recibo para impressão
  const [lastPaymentReceipt, setLastPaymentReceipt] = useState<{
    receipt_number: string
    amount: number
    receivable: Receivable
    paid_on: string
    method: string
  } | null>(null)
  const [isReceiptOpen, setIsReceiptOpen] = useState(false)

  // Form de Pagamento
  const [payAmount, setPayAmount] = useState<number>(0)
  const [payMethod, setPayMethod] = useState<PaymentMethod>('pix')
  const [payDate, setPayDate] = useState(new Date().toISOString().slice(0, 10))
  const [payDiscount, setPayDiscount] = useState<number>(0)
  const [payInterest, setPayInterest] = useState<number>(0)
  const [payPenalty, setPayPenalty] = useState<number>(0)
  const [payNotes, setPayNotes] = useState('')

  const getWeekRange = (offset: number) => {
    const now = new Date()
    const currentDay = now.getDay()
    const monday = new Date(now)
    const diff = (currentDay === 0 ? -6 : 1) - currentDay
    monday.setDate(now.getDate() + diff + offset * 7)
    monday.setHours(0, 0, 0, 0)

    const sunday = new Date(monday)
    sunday.setDate(monday.getDate() + 6)
    sunday.setHours(23, 59, 59, 999)

    return { monday, sunday }
  }

  const { monday, sunday } = getWeekRange(weekOffset)
  const startStr = monday.toISOString().slice(0, 10)
  const endStr = sunday.toISOString().slice(0, 10)

  const loadReceivables = async () => {
    try {
      const rec = await fleetApi.listReceivables()
      startTransition(() => {
        setReceivables(rec)
      })
    } catch (err) {
      console.error(err)
      toast.error('Erro ao carregar recebíveis.')
    }
  }

  useEffect(() => {
    document.title = 'Recebimentos | Gestão de Locação de Veículos'
    loadReceivables()
  }, [])

  const todayStr = new Date().toISOString().slice(0, 10)

  // Status visual:
  // Verde = pago
  // Amarelo = próximo do vencimento (<= 3 dias)
  // Vermelho = vencido
  // Azul = parcial
  // Cinza = aguardando vencimento futuro
  const getItemStatusColor = (r: Receivable) => {
    if (r.status === 'pago') return 'bg-emerald-500 text-white'
    if (r.status === 'parcial') return 'bg-blue-600 text-white'
    if (r.due_date < todayStr) return 'bg-rose-600 text-white'

    // Diferença em dias
    const diffDays = Math.ceil(
      (new Date(r.due_date).getTime() - new Date(todayStr).getTime()) / (1000 * 3600 * 24),
    )
    if (diffDays <= 3) return 'bg-amber-500 text-white'
    return 'bg-slate-400 text-white'
  }

  const getItemStatusBadge = (r: Receivable) => {
    if (r.status === 'pago')
      return <Badge className="bg-emerald-600 hover:bg-emerald-700">Pago Integral</Badge>
    if (r.status === 'parcial')
      return <Badge className="bg-blue-600 hover:bg-blue-700">Pagamento Parcial</Badge>
    if (r.due_date < todayStr)
      return <Badge className="bg-rose-600 hover:bg-rose-700">Vencido</Badge>

    const diffDays = Math.ceil(
      (new Date(r.due_date).getTime() - new Date(todayStr).getTime()) / (1000 * 3600 * 24),
    )
    if (diffDays <= 3)
      return <Badge className="bg-amber-500 hover:bg-amber-600">Próximo Vencimento</Badge>

    return (
      <Badge variant="outline" className="border-slate-400 text-slate-600">
        Aguardando
      </Badge>
    )
  }

  const handleOpenPayment = (r: Receivable) => {
    setSelectedReceivable(r)
    const totalDue =
      r.base_amount_cents +
      (r.interest_cents || 0) +
      (r.penalty_cents || 0) -
      (r.discount_cents || 0) -
      r.received_cents
    setPayAmount(totalDue)
    setPayDiscount(0)
    setPayInterest(0)
    setPayPenalty(0)
    setPayNotes('')
    setPayDate(new Date().toISOString().slice(0, 10))
    setIsPayOpen(true)
  }

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedReceivable) return
    setIsSubmitting(true)
    try {
      const res = await fleetApi.registerPayment(selectedReceivable.id, {
        amount_cents: payAmount,
        paid_on: payDate,
        method: payMethod,
        discount_cents: payDiscount,
        interest_cents: payInterest,
        penalty_cents: payPenalty,
        notes: payNotes,
      })

      toast.success(`Pagamento registrado com sucesso! Recibo: ${res.receipt_number}`)
      setIsPayOpen(false)

      setLastPaymentReceipt({
        receipt_number: res.receipt_number,
        amount: payAmount,
        receivable: selectedReceivable,
        paid_on: payDate,
        method: payMethod,
      })
      setIsReceiptOpen(true)

      loadReceivables()
    } catch (err: unknown) {
      console.error(err)
      const msg = err instanceof Error ? err.message : 'Falha ao processar pagamento.'
      toast.error(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleWhatsAppBilling = (r: Receivable) => {
    const client = r.expand?.contract?.expand?.client
    const vehicle = r.expand?.contract?.expand?.vehicle
    if (!client?.phone) {
      toast.error('Telefone do cliente não cadastrado!')
      return
    }

    const cleanPhone = client.phone.replace(/\D/g, '')
    const fullPhone = cleanPhone.startsWith('55') ? cleanPhone : `55${cleanPhone}`

    const balance =
      r.base_amount_cents +
      (r.interest_cents || 0) +
      (r.penalty_cents || 0) -
      (r.discount_cents || 0) -
      r.received_cents

    const msg = `Olá ${client.full_name}, aqui é da AutoLocadora. Lembramos do vencimento da sua locação do veículo ${vehicle?.model || ''} (${vehicle?.plate || ''}) no valor de ${formatCurrencyBRL(balance)} referente ao contrato ${r.expand?.contract?.contract_number || ''} com data de ${formatDateBR(r.due_date)}. Qualquer dúvida estamos à disposição!`

    const url = `https://wa.me/${fullPhone}?text=${encodeURIComponent(msg)}`
    window.open(url, '_blank')
  }

  // Filtragem
  const filtered = receivables.filter((r) => {
    const term = search.toLowerCase()
    const clientName = r.expand?.contract?.expand?.client?.full_name?.toLowerCase() || ''
    const vehiclePlate = r.expand?.contract?.expand?.vehicle?.plate?.toLowerCase() || ''
    const matchesSearch = clientName.includes(term) || vehiclePlate.includes(term)

    if (!matchesSearch) return false

    if (statusFilter === 'semana') {
      return r.due_date >= startStr && r.due_date <= endStr
    }
    if (statusFilter === 'vencidos') {
      return r.status !== 'pago' && r.due_date < todayStr
    }
    if (statusFilter !== 'todos') {
      return r.status === statusFilter
    }
    return true
  })

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <BadgeDollarSign className="w-6 h-6 text-blue-700" />
            Painel Semanal de Recebimentos
          </h1>
          <p className="text-sm text-slate-500">
            Controle de parcelas por situação, baixas manuais com livro-caixa automático e cobrança
            WhatsApp
          </p>
        </div>

        {/* Navegação Semanal */}
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setWeekOffset((p) => p - 1)}
            aria-label="Semana anterior"
          >
            <ChevronLeft className="w-4 h-4 mr-1" />
            Anterior
          </Button>

          <Button
            variant={statusFilter === 'semana' ? 'default' : 'secondary'}
            size="sm"
            onClick={() => {
              setWeekOffset(0)
              setStatusFilter('semana')
            }}
          >
            Semana Atual ({formatDateBR(startStr)} a {formatDateBR(endStr)})
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setWeekOffset((p) => p + 1)}
            aria-label="Próxima semana"
          >
            Próxima
            <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        </div>
      </div>

      {/* Legenda de Cores do Painel */}
      <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-4 text-xs">
        <span className="font-semibold text-slate-600 dark:text-slate-400">Situações:</span>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" />
          <span>Pago integralmente</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-blue-600 inline-block" />
          <span>Pagamento parcial</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-amber-500 inline-block" />
          <span>Próximo do vencimento</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-rose-600 inline-block" />
          <span>Vencido</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-slate-400 inline-block" />
          <span>Aguardando vencimento</span>
        </div>
      </div>

      {/* Busca e Filtros */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Buscar por cliente ou placa..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-white dark:bg-slate-900"
          />
        </div>

        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px] bg-white dark:bg-slate-900">
            <SelectValue placeholder="Filtro de período" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos os recebíveis</SelectItem>
            <SelectItem value="semana">Semana selecionada</SelectItem>
            <SelectItem value="vencidos">Somente vencidos</SelectItem>
            <SelectItem value="aguardando">Aguardando</SelectItem>
            <SelectItem value="parcial">Parcial</SelectItem>
            <SelectItem value="pago">Quitados</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Tabela de Recebíveis */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Situação</TableHead>
                <TableHead>Locatário</TableHead>
                <TableHead>Veículo / Placa</TableHead>
                <TableHead>Vencimento</TableHead>
                <TableHead>Valor Previsto</TableHead>
                <TableHead>Valor Recebido</TableHead>
                <TableHead>Saldo Pendente</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-slate-500">
                    Nenhum recebimento encontrado para o filtro.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((r) => {
                  const client = r.expand?.contract?.expand?.client
                  const vehicle = r.expand?.contract?.expand?.vehicle
                  const totalExpected =
                    r.base_amount_cents +
                    (r.interest_cents || 0) +
                    (r.penalty_cents || 0) -
                    (r.discount_cents || 0)
                  const balance = totalExpected - r.received_cents

                  return (
                    <TableRow key={r.id}>
                      <TableCell>{getItemStatusBadge(r)}</TableCell>
                      <TableCell className="font-semibold text-xs text-slate-900 dark:text-slate-100">
                        {client?.full_name || 'Locatário'}
                      </TableCell>
                      <TableCell className="text-xs">
                        {vehicle?.model}{' '}
                        <span className="font-mono font-bold ml-1 bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded text-[11px]">
                          {vehicle?.plate}
                        </span>
                      </TableCell>
                      <TableCell className="text-xs font-mono">
                        {formatDateBR(r.due_date)}
                      </TableCell>
                      <TableCell className="text-xs font-mono font-semibold">
                        {formatCurrencyBRL(totalExpected)}
                      </TableCell>
                      <TableCell className="text-xs font-mono text-emerald-700 font-semibold">
                        {formatCurrencyBRL(r.received_cents)}
                      </TableCell>
                      <TableCell className="text-xs font-mono font-semibold text-rose-700">
                        {formatCurrencyBRL(balance)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-emerald-700 hover:bg-emerald-50 h-8"
                            onClick={() => handleWhatsAppBilling(r)}
                            title="Cobrar via WhatsApp"
                          >
                            <MessageCircle className="w-4 h-4 mr-1" />
                            Cobrar
                          </Button>

                          {r.status !== 'pago' && (
                            <Button
                              size="sm"
                              className="bg-blue-700 hover:bg-blue-800 text-white h-8"
                              onClick={() => handleOpenPayment(r)}
                            >
                              Registrar Pagamento
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Diálogo de Baixa de Pagamento */}
      <Dialog open={isPayOpen} onOpenChange={setIsPayOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Registrar Pagamento</DialogTitle>
            <DialogDescription>
              A baixa registrará a entrada no livro-caixa financeiro automaticamente sem
              duplicidade.
            </DialogDescription>
          </DialogHeader>

          {selectedReceivable && (
            <form onSubmit={handlePaymentSubmit} className="space-y-4 py-2">
              <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg text-xs space-y-1">
                <p>
                  <strong>Locatário:</strong>{' '}
                  {selectedReceivable.expand?.contract?.expand?.client?.full_name}
                </p>
                <p>
                  <strong>Veículo:</strong>{' '}
                  {selectedReceivable.expand?.contract?.expand?.vehicle?.model} (
                  {selectedReceivable.expand?.contract?.expand?.vehicle?.plate})
                </p>
                <p>
                  <strong>Vencimento:</strong> {formatDateBR(selectedReceivable.due_date)}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="payAmount">Valor do Pagamento (R$) *</Label>
                  <Input
                    id="payAmount"
                    type="number"
                    step="0.01"
                    required
                    value={payAmount / 100}
                    onChange={(e) => setPayAmount(Math.round(Number(e.target.value) * 100))}
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="payMethod">Forma de Pagamento *</Label>
                  <Select
                    value={payMethod}
                    onValueChange={(val: PaymentMethod) => setPayMethod(val)}
                  >
                    <SelectTrigger id="payMethod">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pix">PIX</SelectItem>
                      <SelectItem value="dinheiro">Dinheiro</SelectItem>
                      <SelectItem value="transferencia">Transferência</SelectItem>
                      <SelectItem value="boleto">Boleto</SelectItem>
                      <SelectItem value="cartao">Cartão de Crédito/Débito</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                  <Label htmlFor="payDiscount">Desconto (R$)</Label>
                  <Input
                    id="payDiscount"
                    type="number"
                    step="0.01"
                    value={payDiscount / 100}
                    onChange={(e) => setPayDiscount(Math.round(Number(e.target.value) * 100))}
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="payInterest">Juros (R$)</Label>
                  <Input
                    id="payInterest"
                    type="number"
                    step="0.01"
                    value={payInterest / 100}
                    onChange={(e) => setPayInterest(Math.round(Number(e.target.value) * 100))}
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="payPenalty">Multa (R$)</Label>
                  <Input
                    id="payPenalty"
                    type="number"
                    step="0.01"
                    value={payPenalty / 100}
                    onChange={(e) => setPayPenalty(Math.round(Number(e.target.value) * 100))}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="payDate">Data do Pagamento</Label>
                <Input
                  id="payDate"
                  type="date"
                  value={payDate}
                  onChange={(e) => setPayDate(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="payNotes">Observações do Recebimento</Label>
                <Input
                  id="payNotes"
                  placeholder="Ex: Comprovante enviado via WhatsApp"
                  value={payNotes}
                  onChange={(e) => setPayNotes(e.target.value)}
                />
              </div>

              <DialogFooter className="pt-4">
                <Button type="button" variant="outline" onClick={() => setIsPayOpen(false)}>
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-blue-700 hover:bg-blue-800 text-white"
                >
                  {isSubmitting ? 'Processando baixa...' : 'Confirmar Baixa'}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Diálogo / Recibo de Pagamento para Impressão */}
      <Dialog open={isReceiptOpen} onOpenChange={setIsReceiptOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              Recibo de Pagamento Gerado
            </DialogTitle>
            <DialogDescription>Comprovante oficial emitido pelo sistema</DialogDescription>
          </DialogHeader>

          {lastPaymentReceipt && (
            <div className="space-y-4 py-2 border rounded-xl p-4 bg-slate-50 dark:bg-slate-900 text-xs">
              <div className="text-center pb-2 border-b">
                <p className="font-bold text-sm">AUTOLOCADORA GESTÃO DE VEÍCULOS</p>
                <p className="text-[11px] text-slate-500">Comprovante de Quitação</p>
                <p className="font-mono font-bold text-blue-700 mt-1">
                  {lastPaymentReceipt.receipt_number}
                </p>
              </div>

              <div className="space-y-1">
                <p>
                  <strong>Recebemos de:</strong>{' '}
                  {lastPaymentReceipt.receivable.expand?.contract?.expand?.client?.full_name}
                </p>
                <p>
                  <strong>CPF:</strong>{' '}
                  {lastPaymentReceipt.receivable.expand?.contract?.expand?.client?.cpf}
                </p>
                <p>
                  <strong>Valor Pago:</strong>{' '}
                  <span className="font-bold text-emerald-700 text-sm">
                    {formatCurrencyBRL(lastPaymentReceipt.amount)}
                  </span>
                </p>
                <p>
                  <strong>Forma de Pagamento:</strong>{' '}
                  <span className="uppercase">{lastPaymentReceipt.method}</span>
                </p>
                <p>
                  <strong>Data da Quitação:</strong> {formatDateBR(lastPaymentReceipt.paid_on)}
                </p>
                <p>
                  <strong>Referência:</strong> Parcela #
                  {lastPaymentReceipt.receivable.installment_number} do Contrato{' '}
                  {lastPaymentReceipt.receivable.expand?.contract?.contract_number}
                </p>
              </div>

              <div className="pt-4 border-t text-center text-[10px] text-slate-400">
                Sistema de Gestão Profissional de Frota • Autenticação Digital
              </div>
            </div>
          )}

          <DialogFooter className="pt-2">
            <Button
              variant="outline"
              onClick={() => {
                window.print()
              }}
            >
              <Printer className="w-4 h-4 mr-2" />
              Imprimir Recibo
            </Button>
            <Button onClick={() => setIsReceiptOpen(false)}>Concluir</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
