// src/controllers/privacyController.cjs
// POPIA data-subject requests: customers submit them from /privacy/request,
// admins track and complete them from Admin -> Privacy requests.
const { PrivacyRequest, sequelize } = require('../models/index.cjs')
const { exportPersonalData, erasePersonalData } = require('../services/privacyService.cjs')

const REQUEST_TYPES = ['access', 'correction', 'deletion', 'objection']
const REQUEST_STATUSES = ['New', 'In progress', 'Completed', 'Rejected']
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const reference = (id) => `PR-${String(id).padStart(5, '0')}`

/**
 * POST /api/privacy/requests (public)
 * Body: { request_type, name, email, details? }
 */
const createPrivacyRequest = async (req, res, next) => {
  const requestType = String(req.body.request_type || '').trim().toLowerCase()
  const name = String(req.body.name || '').trim()
  const email = String(req.body.email || '').trim().toLowerCase()
  const details = String(req.body.details || '').trim()

  if (!REQUEST_TYPES.includes(requestType)) {
    return res.status(400).json({ message: 'Please choose what you would like us to do.' })
  }
  if (name.length < 2 || name.length > 100) {
    return res.status(400).json({ message: 'Name must be between 2 and 100 characters.' })
  }
  if (!EMAIL.test(email) || email.length > 150) {
    return res.status(400).json({ message: 'Please enter the email address you used with us.' })
  }
  if (details.length > 2000) {
    return res.status(400).json({ message: 'Details must be 2000 characters or fewer.' })
  }
  if (requestType === 'correction' && details.length < 5) {
    return res.status(400).json({ message: 'Please tell us what needs to be corrected.' })
  }

  try {
    const request = await PrivacyRequest.create({
      request_type: requestType,
      name,
      email,
      details: details || null,
      status: 'New',
    })
    return res.status(201).json({
      message: 'Request received. We will respond within 30 days.',
      reference: reference(request.request_id),
    })
  } catch (error) {
    next(error)
  }
}

/** GET /api/admin/privacy-requests?status=New */
const listPrivacyRequests = async (req, res, next) => {
  try {
    const where = {}
    if (REQUEST_STATUSES.includes(req.query.status)) where.status = req.query.status
    const requests = await PrivacyRequest.findAll({ where, order: [['created_at', 'DESC']] })
    res.json({
      requests: requests.map((r) => ({ ...r.toJSON(), reference: reference(r.request_id) })),
    })
  } catch (error) {
    next(error)
  }
}

async function findRequest(req, res) {
  const request = await PrivacyRequest.findByPk(req.params.id)
  if (!request) res.status(404).json({ message: 'Privacy request not found' })
  return request
}

function resolution(status, req) {
  return ['Completed', 'Rejected'].includes(status)
    ? { resolved_at: new Date(), resolved_by_admin_id: req.user?.user_id || null }
    : { resolved_at: null, resolved_by_admin_id: null }
}

/** PATCH /api/admin/privacy-requests/:id  Body: { status, admin_note? } */
const updatePrivacyRequest = async (req, res, next) => {
  const status = String(req.body.status || '').trim()
  const note = String(req.body.admin_note || '').trim()
  if (!REQUEST_STATUSES.includes(status)) {
    return res.status(400).json({ message: `Status must be one of: ${REQUEST_STATUSES.join(', ')}` })
  }
  if (note.length > 500) {
    return res.status(400).json({ message: 'Note must be 500 characters or fewer.' })
  }
  try {
    const request = await findRequest(req, res)
    if (!request) return
    await request.update({ status, admin_note: note || request.admin_note, ...resolution(status, req) })
    res.json({ message: 'Privacy request updated', request })
  } catch (error) {
    next(error)
  }
}

/** GET /api/admin/privacy-requests/:id/export - copy of the person's data */
const exportPrivacyData = async (req, res, next) => {
  try {
    const request = await findRequest(req, res)
    if (!request) return
    const data = await exportPersonalData(request.email)
    res.setHeader('Content-Disposition', `attachment; filename="${reference(request.request_id)}-data.json"`)
    res.json(data)
  } catch (error) {
    next(error)
  }
}

/** POST /api/admin/privacy-requests/:id/erase - deletion requests only */
const erasePrivacyData = async (req, res, next) => {
  try {
    const request = await findRequest(req, res)
    if (!request) return
    if (!['deletion', 'objection'].includes(request.request_type)) {
      return res.status(400).json({ message: 'Only deletion or objection requests can erase data.' })
    }
    const summary = await sequelize.transaction(async (transaction) => {
      const result = await erasePersonalData(request.email, { transaction })
      const note =
        `Removed details from ${result.quotesAnonymised} quote(s) and ${result.ordersAnonymised} order(s).` +
        (result.ordersRetained ? ` ${result.ordersRetained} order(s) kept for the 5-year tax retention period.` : '')
      await request.update(
        { status: 'Completed', admin_note: note, ...resolution('Completed', req) },
        { transaction }
      )
      return { ...result, note }
    })
    res.json({ message: 'Personal data removed', ...summary })
  } catch (error) {
    next(error)
  }
}

module.exports = {
  createPrivacyRequest,
  listPrivacyRequests,
  updatePrivacyRequest,
  exportPrivacyData,
  erasePrivacyData,
  REQUEST_TYPES,
  REQUEST_STATUSES,
}

// References
//
// Title: Protection of Personal Information Act 4 of 2013 (sections 23-25)
// Author: Republic of South Africa
// Date: 2013
// Version: Act 4 of 2013
// Availability: https://www.gov.za/documents/protection-personal-information-act
//
// Title: Transactions | Sequelize
// Author: Sequelize
// Date: (N/A)
// Version: Sequelize 6.37.8
// Availability: https://sequelize.org/docs/v6/other-topics/transactions/
