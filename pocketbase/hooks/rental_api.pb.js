routerAdd(
  'POST',
  '/backend/v1/fleet/contracts',
  (e) => {
    if (
      !e.auth ||
      !e.auth.getBool('active') ||
      ['administrador', 'operacional'].indexOf(e.auth.getString('role')) < 0
    )
      throw new ForbiddenError('Você não tem permissão para realizar esta ação.')
    const body = e.requestInfo().body
    const startDate = String(body.start_date || '')
    const endDate = String(body.end_date || '')
    const firstDueDate = String(body.first_due_date || '')
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(startDate) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(endDate) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(firstDueDate)
    )
      throw new BadRequestError('Informe datas válidas para o contrato e os vencimentos.')
    if (endDate < startDate)
      throw new BadRequestError('A data final deve ser igual ou posterior à data inicial.')
    if (['semanal', 'quinzenal', 'mensal'].indexOf(body.frequency) < 0)
      throw new BadRequestError('Periodicidade inválida.')
    const installmentCount = Number(body.installment_count)
    const installmentValue = Number(body.installment_value_cents)
    const depositValue = Number(body.security_deposit_cents || 0)
    const mileageLimit = Number(body.mileage_limit_km || 0)
    const excessRate = Number(body.excess_km_rate_cents || 0)
    if (!Number.isInteger(installmentCount) || installmentCount < 1 || installmentCount > 120)
      throw new BadRequestError('A quantidade de parcelas deve ficar entre 1 e 120.')
    if (!Number.isInteger(installmentValue) || installmentValue < 1)
      throw new BadRequestError('Informe o valor da parcela em centavos.')
    if (
      ![depositValue, mileageLimit, excessRate].every(
        (value) => Number.isInteger(value) && value >= 0,
      )
    )
      throw new BadRequestError('Caução, quilometragem e tarifa devem ser valores válidos.')
    if (!/^[a-z0-9]{15}$/.test(body.vehicle || '') || !/^[a-z0-9]{15}$/.test(body.client || ''))
      throw new BadRequestError('Cliente ou veículo inválido.')

    let response = null
    e.app.runInTransaction((txApp) => {
      txApp.findRecordById('vehicles', body.vehicle)
      txApp.findRecordById('clients', body.client)
      const conflicts = txApp.findRecordsByFilter(
        'contracts',
        "vehicle = {:vehicle} && status = 'ativo' && start_date <= {:endDate} && end_date >= {:startDate}",
        'start_date',
        1,
        0,
        { vehicle: body.vehicle, endDate: endDate, startDate: startDate },
      )
      if (conflicts.length > 0)
        throw new BadRequestError('Este veículo já possui um contrato ativo no período informado.')

      const contract = new Record(txApp.findCollectionByNameOrId('contracts'))
      const contractNumber =
        'CTR-' +
        new Date().toISOString().slice(0, 10).replace(/-/g, '') +
        '-' +
        $security.randomString(5).toUpperCase()
      contract.set('contract_number', contractNumber)
      contract.set('client', body.client)
      contract.set('vehicle', body.vehicle)
      contract.set('start_date', startDate)
      contract.set('end_date', endDate)
      contract.set('first_due_date', firstDueDate)
      contract.set('frequency', body.frequency)
      contract.set('installment_count', installmentCount)
      contract.set('installment_value_cents', installmentValue)
      contract.set('total_value_cents', installmentValue * installmentCount)
      contract.set('security_deposit_cents', depositValue)
      contract.set('mileage_limit_km', mileageLimit)
      contract.set('excess_km_rate_cents', excessRate)
      contract.set('status', 'ativo')
      contract.set('terms', String(body.terms || ''))
      contract.set('created_by', e.auth.id)
      txApp.save(contract)

      const receivablesCollection = txApp.findCollectionByNameOrId('receivables')
      const firstParts = firstDueDate.split('-')
      for (let index = 0; index < installmentCount; index++) {
        const due = new Date(
          Date.UTC(Number(firstParts[0]), Number(firstParts[1]) - 1, Number(firstParts[2])),
        )
        if (body.frequency === 'semanal') due.setUTCDate(due.getUTCDate() + index * 7)
        if (body.frequency === 'quinzenal') due.setUTCDate(due.getUTCDate() + index * 15)
        if (body.frequency === 'mensal') due.setUTCMonth(due.getUTCMonth() + index)
        const receivable = new Record(receivablesCollection)
        receivable.set('contract', contract.id)
        receivable.set('due_date', due.toISOString().slice(0, 10))
        receivable.set('installment_number', index + 1)
        receivable.set('base_amount_cents', installmentValue)
        receivable.set('status', 'aguardando')
        receivable.set('created_by', e.auth.id)
        txApp.save(receivable)
      }

      const vehicle = txApp.findRecordById('vehicles', body.vehicle)
      vehicle.set('status', 'alugado')
      txApp.save(vehicle)
      const event = new Record(txApp.findCollectionByNameOrId('contract_events'))
      event.set('contract', contract.id)
      event.set('action', 'criado')
      event.set('details', installmentCount + ' recebimento(s) previsto(s) gerado(s).')
      event.set('responsible', e.auth.id)
      txApp.save(event)
      response = {
        id: contract.id,
        contract_number: contractNumber,
        receivables_created: installmentCount,
      }
    })
    return e.json(201, response)
  },
  $apis.requireAuth('users'),
  $apis.bodyLimit(1048576),
)

routerAdd(
  'PATCH',
  '/backend/v1/fleet/contracts/{id}',
  (e) => {
    if (
      !e.auth ||
      !e.auth.getBool('active') ||
      ['administrador', 'operacional'].indexOf(e.auth.getString('role')) < 0
    )
      throw new ForbiddenError('Você não tem permissão para realizar esta ação.')
    const id = e.request.pathValue('id')
    const body = e.requestInfo().body
    const action = String(body.action || '')
    if (['renovar', 'encerrar', 'cancelar'].indexOf(action) < 0)
      throw new BadRequestError('Ação de contrato inválida.')
    let response = null
    e.app.runInTransaction((txApp) => {
      const contract = txApp.findRecordById('contracts', id)
      if (action === 'renovar') {
        if (contract.getString('status') !== 'ativo')
          throw new BadRequestError('Somente contratos ativos podem ser renovados.')
        const newEndDate = String(body.end_date || '')
        if (!/^\d{4}-\d{2}-\d{2}$/.test(newEndDate) || newEndDate <= contract.getString('end_date'))
          throw new BadRequestError('A nova data final deve ser posterior à atual.')
        const conflicts = txApp.findRecordsByFilter(
          'contracts',
          "id != {:id} && vehicle = {:vehicle} && status = 'ativo' && start_date <= {:endDate} && end_date >= {:oldEnd}",
          'start_date',
          1,
          0,
          {
            id: id,
            vehicle: contract.getString('vehicle'),
            endDate: newEndDate,
            oldEnd: contract.getString('end_date'),
          },
        )
        if (conflicts.length > 0)
          throw new BadRequestError('A renovação conflita com outro contrato deste veículo.')
        const additional = Number(body.additional_installments || 1)
        if (!Number.isInteger(additional) || additional < 1 || additional > 24)
          throw new BadRequestError('Informe de 1 a 24 parcelas adicionais.')
        const oldCount = contract.getInt('installment_count')
        const value = contract.getInt('installment_value_cents')
        const firstParts = contract.getString('first_due_date').split('-')
        const receivablesCollection = txApp.findCollectionByNameOrId('receivables')
        for (let index = 0; index < additional; index++) {
          const due = new Date(
            Date.UTC(Number(firstParts[0]), Number(firstParts[1]) - 1, Number(firstParts[2])),
          )
          const offset = oldCount + index
          if (contract.getString('frequency') === 'semanal')
            due.setUTCDate(due.getUTCDate() + offset * 7)
          if (contract.getString('frequency') === 'quinzenal')
            due.setUTCDate(due.getUTCDate() + offset * 15)
          if (contract.getString('frequency') === 'mensal')
            due.setUTCMonth(due.getUTCMonth() + offset)
          const receivable = new Record(receivablesCollection)
          receivable.set('contract', id)
          receivable.set('due_date', due.toISOString().slice(0, 10))
          receivable.set('installment_number', offset + 1)
          receivable.set('base_amount_cents', value)
          receivable.set('status', 'aguardando')
          receivable.set('created_by', e.auth.id)
          txApp.save(receivable)
        }
        contract.set('end_date', newEndDate)
        contract.set('installment_count', oldCount + additional)
        contract.set('total_value_cents', value * (oldCount + additional))
        txApp.save(contract)
        const event = new Record(txApp.findCollectionByNameOrId('contract_events'))
        event.set('contract', id)
        event.set('action', 'renovado')
        event.set('details', additional + ' parcela(s) adicionada(s), até ' + newEndDate + '.')
        event.set('responsible', e.auth.id)
        txApp.save(event)
        response = { id: id, status: 'ativo', receivables_created: additional }
        return
      }

      const today = new Date().toISOString().slice(0, 10)
      const newStatus = action === 'encerrar' ? 'encerrado' : 'cancelado'
      contract.set('status', newStatus)
      contract.set('closed_at', today)
      txApp.save(contract)
      if (newStatus === 'cancelado') {
        const pending = txApp.findRecordsByFilter(
          'receivables',
          "contract = {:id} && status != 'pago'",
          '',
          200,
          0,
          { id: id },
        )
        for (const item of pending) {
          item.set('status', 'cancelado')
          txApp.save(item)
        }
      }
      const other = txApp.findRecordsByFilter(
        'contracts',
        "id != {:id} && vehicle = {:vehicle} && status = 'ativo'",
        '',
        1,
        0,
        { id: id, vehicle: contract.getString('vehicle') },
      )
      if (other.length === 0) {
        const vehicle = txApp.findRecordById('vehicles', contract.getString('vehicle'))
        vehicle.set('status', 'disponivel')
        txApp.save(vehicle)
      }
      const event = new Record(txApp.findCollectionByNameOrId('contract_events'))
      event.set('contract', id)
      event.set('action', newStatus)
      event.set('details', 'Contrato ' + newStatus + ' em ' + today + '.')
      event.set('responsible', e.auth.id)
      txApp.save(event)
      response = { id: id, status: newStatus }
    })
    return e.json(200, response)
  },
  $apis.requireAuth('users'),
  $apis.bodyLimit(1048576),
)

routerAdd(
  'POST',
  '/backend/v1/fleet/receivables/{id}/payments',
  (e) => {
    if (
      !e.auth ||
      !e.auth.getBool('active') ||
      ['administrador', 'financeiro'].indexOf(e.auth.getString('role')) < 0
    )
      throw new ForbiddenError('Você não tem permissão para registrar pagamentos.')
    const id = e.request.pathValue('id')
    const body = e.requestInfo().body
    const amount = Number(body.amount_cents)
    const discount = Number(body.discount_cents || 0)
    const interest = Number(body.interest_cents || 0)
    const penalty = Number(body.penalty_cents || 0)
    const paidOn = String(body.paid_on || '')
    const method = String(body.method || '')
    if (
      !Number.isInteger(amount) ||
      amount < 1 ||
      ![discount, interest, penalty].every((value) => Number.isInteger(value) && value >= 0)
    )
      throw new BadRequestError('Informe os valores em centavos, sem números negativos.')
    if (!/^\d{4}-\d{2}-\d{2}$/.test(paidOn))
      throw new BadRequestError('Informe uma data de pagamento válida.')
    if (['pix', 'dinheiro', 'transferencia', 'boleto', 'cartao'].indexOf(method) < 0)
      throw new BadRequestError('Forma de pagamento inválida.')

    let response = null
    e.app.runInTransaction((txApp) => {
      const receivable = txApp.findRecordById('receivables', id)
      if (['pago', 'cancelado'].indexOf(receivable.getString('status')) >= 0)
        throw new BadRequestError('Este recebimento não aceita novos pagamentos.')
      const newDiscount = receivable.getInt('discount_cents') + discount
      const newInterest = receivable.getInt('interest_cents') + interest
      const newPenalty = receivable.getInt('penalty_cents') + penalty
      const total = receivable.getInt('base_amount_cents') - newDiscount + newInterest + newPenalty
      if (total < 1)
        throw new BadRequestError('O desconto não pode zerar ou tornar negativo o recebimento.')
      const balance = total - receivable.getInt('received_cents')
      if (amount > balance) throw new BadRequestError('O pagamento é maior que o saldo pendente.')

      const payment = new Record(txApp.findCollectionByNameOrId('payments'))
      const receiptNumber =
        'REC-' + paidOn.replace(/-/g, '') + '-' + $security.randomString(6).toUpperCase()
      payment.set('receivable', id)
      payment.set('amount_cents', amount)
      payment.set('method', method)
      payment.set('paid_on', paidOn)
      payment.set('receipt_number', receiptNumber)
      payment.set('notes', String(body.notes || ''))
      payment.set('created_by', e.auth.id)
      txApp.save(payment)

      const received = receivable.getInt('received_cents') + amount
      const status = received >= total ? 'pago' : 'parcial'
      receivable.set('discount_cents', newDiscount)
      receivable.set('interest_cents', newInterest)
      receivable.set('penalty_cents', newPenalty)
      receivable.set('received_cents', received)
      receivable.set('status', status)
      txApp.save(receivable)

      const contract = txApp.findRecordById('contracts', receivable.getString('contract'))
      const accounts = txApp.findRecordsByFilter(
        'financial_accounts',
        'active = true',
        'created',
        1,
        0,
      )
      if (accounts.length === 0)
        throw new BadRequestError('Nenhuma conta financeira ativa foi encontrada.')
      const entry = new Record(txApp.findCollectionByNameOrId('financial_entries'))
      entry.set('entry_date', paidOn)
      entry.set('nature', 'entrada')
      entry.set(
        'category',
        interest + penalty > 0 && amount <= interest + penalty
          ? 'juros_multas_contratuais'
          : 'locacao',
      )
      entry.set('amount_cents', amount)
      entry.set(
        'description',
        'Pagamento ' + receiptNumber + ' do contrato ' + contract.getString('contract_number'),
      )
      entry.set('account', accounts[0].id)
      entry.set('vehicle', contract.getString('vehicle'))
      entry.set('client', contract.getString('client'))
      entry.set('contract', contract.id)
      entry.set('payment', payment.id)
      entry.set('automatic', true)
      entry.set('created_by', e.auth.id)
      txApp.save(entry)
      response = {
        payment_id: payment.id,
        receipt_number: receiptNumber,
        status: status,
        received_cents: received,
        balance_cents: total - received,
      }
    })
    return e.json(201, response)
  },
  $apis.requireAuth('users'),
  $apis.bodyLimit(1048576),
)

routerAdd(
  'POST',
  '/backend/v1/fleet/fines/{id}/confirm',
  (e) => {
    if (!e.auth || !e.auth.getBool('active') || e.auth.getString('role') !== 'administrador')
      throw new ForbiddenError('Somente administradores podem confirmar o responsável pela multa.')
    const fine = e.app.findRecordById('fines', e.request.pathValue('id'))
    const body = e.requestInfo().body
    const clientId = String(body.client || fine.getString('suggested_client'))
    if (!clientId) throw new BadRequestError('Selecione o cliente responsável antes de confirmar.')
    e.app.findRecordById('clients', clientId)
    fine.set('assigned_client', clientId)
    fine.set('admin_confirmed', true)
    fine.set('confirmed_by', e.auth.id)
    fine.set('status', 'confirmada')
    e.app.save(fine)
    return e.json(200, { id: fine.id, status: 'confirmada', assigned_client: clientId })
  },
  $apis.requireAuth('users'),
  $apis.bodyLimit(1048576),
)

onRecordCreateRequest(
  (e) => {
    if (!e.auth) throw new ForbiddenError('Autenticação obrigatória.')
    e.record.set('created_by', e.auth.id)
    if (e.collection.name === 'fines' && e.auth.getString('role') !== 'administrador') {
      e.record.set('assigned_client', '')
      e.record.set('admin_confirmed', false)
      e.record.set('confirmed_by', '')
      e.record.set('status', 'pendente')
    }
    return e.next()
  },
  'vehicles',
  'clients',
  'financial_entries',
  'security_deposits',
  'inspections',
  'maintenances',
  'fines',
)
