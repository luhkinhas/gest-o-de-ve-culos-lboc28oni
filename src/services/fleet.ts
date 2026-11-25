import pb from '@/lib/pocketbase/client'
import type {
  Vehicle,
  Client,
  Contract,
  Receivable,
  FinancialEntry,
  FinancialAccount,
  SecurityDeposit,
  Inspection,
  Maintenance,
  Fine,
  ContractEvent,
} from '@/types/fleet'

export const fleetApi = {
  // Veículos
  async listVehicles(filter?: string, sort = 'brand,model') {
    return pb.collection('vehicles').getFullList<Vehicle>({ filter, sort })
  },
  async getVehicle(id: string) {
    return pb.collection('vehicles').getOne<Vehicle>(id)
  },
  async createVehicle(data: Partial<Vehicle>) {
    return pb.collection('vehicles').create<Vehicle>(data)
  },
  async updateVehicle(id: string, data: Partial<Vehicle>) {
    return pb.collection('vehicles').update<Vehicle>(id, data)
  },
  async deleteVehicle(id: string) {
    return pb.collection('vehicles').delete(id)
  },

  // Clientes
  async listClients(filter?: string, sort = 'full_name') {
    return pb.collection('clients').getFullList<Client>({ filter, sort })
  },
  async getClient(id: string) {
    return pb.collection('clients').getOne<Client>(id)
  },
  async createClient(data: Partial<Client>) {
    return pb.collection('clients').create<Client>(data)
  },
  async updateClient(id: string, data: Partial<Client>) {
    return pb.collection('clients').update<Client>(id, data)
  },
  async deleteClient(id: string) {
    return pb.collection('clients').delete(id)
  },

  // Contratos
  async listContracts(filter?: string, sort = '-start_date') {
    return pb.collection('contracts').getFullList<Contract>({
      filter,
      sort,
      expand: 'client,vehicle',
    })
  },
  async getContract(id: string) {
    return pb.collection('contracts').getOne<Contract>(id, {
      expand: 'client,vehicle',
    })
  },
  async createContract(data: {
    client: string
    vehicle: string
    start_date: string
    end_date: string
    first_due_date: string
    frequency: 'semanal' | 'quinzenal' | 'mensal'
    installment_count: number
    installment_value_cents: number
    security_deposit_cents?: number
    mileage_limit_km?: number
    excess_km_rate_cents?: number
    terms?: string
  }) {
    return pb.send<{ id: string; contract_number: string; receivables_created: number }>(
      '/backend/v1/fleet/contracts',
      {
        method: 'POST',
        body: data,
      },
    )
  },
  async updateContractAction(
    id: string,
    action: 'renovar' | 'encerrar' | 'cancelar',
    data?: { end_date?: string; additional_installments?: number },
  ) {
    return pb.send<{ id: string; status: string; receivables_created?: number }>(
      `/backend/v1/fleet/contracts/${id}`,
      {
        method: 'PATCH',
        body: { action, ...data },
      },
    )
  },
  async listContractEvents(contractId: string) {
    return pb.collection('contract_events').getFullList<ContractEvent>({
      filter: `contract = "${contractId}"`,
      sort: '-created',
      expand: 'responsible',
    })
  },

  // Recebíveis (Receivables)
  async listReceivables(filter?: string, sort = 'due_date') {
    return pb.collection('receivables').getFullList<Receivable>({
      filter,
      sort,
      expand: 'contract,contract.client,contract.vehicle',
    })
  },
  async registerPayment(
    receivableId: string,
    payload: {
      amount_cents: number
      paid_on: string
      method: string
      discount_cents?: number
      interest_cents?: number
      penalty_cents?: number
      notes?: string
    },
  ) {
    return pb.send<{
      payment_id: string
      receipt_number: string
      status: string
      received_cents: number
      balance_cents: number
    }>(`/backend/v1/fleet/receivables/${receivableId}/payments`, {
      method: 'POST',
      body: payload,
    })
  },

  // Cauções (Security Deposits)
  async listSecurityDeposits(filter?: string, sort = '-movement_date') {
    return pb.collection('security_deposits').getFullList<SecurityDeposit>({
      filter,
      sort,
      expand: 'contract,contract.client,contract.vehicle',
    })
  },
  async createSecurityDeposit(data: Partial<SecurityDeposit>) {
    return pb.collection('security_deposits').create<SecurityDeposit>(data)
  },

  // Vistorias (Inspections)
  async listInspections(filter?: string, sort = '-inspection_date') {
    return pb.collection('inspections').getFullList<Inspection>({
      filter,
      sort,
      expand: 'contract,vehicle,client',
    })
  },
  async createInspection(data: Partial<Inspection>) {
    return pb.collection('inspections').create<Inspection>(data)
  },
  async updateInspection(id: string, data: Partial<Inspection>) {
    return pb.collection('inspections').update<Inspection>(id, data)
  },

  // Manutenções
  async listMaintenances(filter?: string, sort = '-service_date') {
    return pb.collection('maintenances').getFullList<Maintenance>({
      filter,
      sort,
      expand: 'vehicle',
    })
  },
  async createMaintenance(data: Partial<Maintenance>) {
    return pb.collection('maintenances').create<Maintenance>(data)
  },
  async updateMaintenance(id: string, data: Partial<Maintenance>) {
    return pb.collection('maintenances').update<Maintenance>(id, data)
  },

  // Multas
  async listFines(filter?: string, sort = '-infraction_date') {
    return pb.collection('fines').getFullList<Fine>({
      filter,
      sort,
      expand: 'vehicle,contract,suggested_client,assigned_client',
    })
  },
  async createFine(data: Partial<Fine>) {
    return pb.collection('fines').create<Fine>(data)
  },
  async updateFine(id: string, data: Partial<Fine>) {
    return pb.collection('fines').update<Fine>(id, data)
  },
  async confirmFineClient(fineId: string, clientId: string) {
    return pb.send<{ id: string; status: string; assigned_client: string }>(
      `/backend/v1/fleet/fines/${fineId}/confirm`,
      {
        method: 'POST',
        body: { client: clientId },
      },
    )
  },

  // Financeiro & Contas
  async listFinancialAccounts() {
    return pb.collection('financial_accounts').getFullList<FinancialAccount>({
      sort: 'name',
    })
  },
  async listFinancialEntries(filter?: string, sort = '-entry_date') {
    return pb.collection('financial_entries').getFullList<FinancialEntry>({
      filter,
      sort,
      expand: 'account,vehicle,client,contract,payment',
    })
  },
  async createFinancialEntry(data: Partial<FinancialEntry>) {
    return pb.collection('financial_entries').create<FinancialEntry>(data)
  },
  async deleteFinancialEntry(id: string) {
    return pb.collection('financial_entries').delete(id)
  },
}
