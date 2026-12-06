import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';
import { store } from './server/store';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

function handleError(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  const statusCode =
    typeof err === 'object' && err !== null && 'statusCode' in err && typeof (err as { statusCode: unknown }).statusCode === 'number'
      ? (err as { statusCode: number }).statusCode
      : 400;
  const message = err instanceof Error ? err.message : 'Unexpected server error';
  res.status(statusCode).json({ error: message });
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'hotel-saas-platform' });
});

// Full operational snapshot
app.get('/api/snapshot', (_req, res) => {
  res.json(store.getSnapshot());
});

// Availability query (read-only)
app.post('/api/availability', (req, res, next) => {
  try {
    const schema = z.object({
      propertyId: z.string().min(1),
      checkInDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      checkOutDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      adults: z.number().int().min(1).max(10),
      children: z.number().int().min(0).max(10),
    });
    const parsed = schema.parse(req.body);
    const results = store.checkAvailability(
      parsed.propertyId,
      parsed.checkInDate,
      parsed.checkOutDate,
      parsed.adults,
      parsed.children
    );
    res.json({ results });
  } catch (err) {
    next(err);
  }
});

// Transactional 10-minute hold
app.post('/api/holds', (req, res, next) => {
  try {
    const schema = z.object({
      propertyId: z.string().min(1),
      roomTypeId: z.string().min(1),
      checkInDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      checkOutDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      adults: z.number().int().min(1).max(10),
      children: z.number().int().min(0).max(10),
      guestNameEn: z.string().min(2),
      guestNameAr: z.string().optional(),
      guestPhone: z.string().min(5),
      guestEmail: z.string().email(),
      specialRequests: z.string().optional(),
    });
    const parsed = schema.parse(req.body);
    const reservation = store.createHold(parsed);
    res.status(201).json({ reservation, snapshot: store.getSnapshot() });
  } catch (err) {
    next(err);
  }
});

app.post('/api/reservations/:id/confirm', (req, res, next) => {
  try {
    const reservation = store.confirmReservation(req.params.id, req.body?.actor);
    res.json({ reservation, snapshot: store.getSnapshot() });
  } catch (err) {
    next(err);
  }
});

app.post('/api/reservations/:id/cancel', (req, res, next) => {
  try {
    const reservation = store.cancelReservation(req.params.id, req.body?.actor);
    res.json({ reservation, snapshot: store.getSnapshot() });
  } catch (err) {
    next(err);
  }
});

app.post('/api/reservations/walk-in', (req, res, next) => {
  try {
    const schema = z.object({
      propertyId: z.string().min(1),
      roomTypeId: z.string().min(1),
      checkInDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      checkOutDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      adults: z.number().int().min(1).max(10),
      children: z.number().int().min(0).max(10),
      guestNameEn: z.string().min(2),
      guestPhone: z.string().min(5),
      guestEmail: z.string().email(),
      guestIdLast4: z.string().min(4).max(4),
      checkInImmediately: z.boolean().optional(),
    });
    const parsed = schema.parse(req.body);
    const reservation = store.createWalkIn(parsed);
    res.status(201).json({ reservation, snapshot: store.getSnapshot() });
  } catch (err) {
    next(err);
  }
});

app.post('/api/stays/:id/check-in', (req, res, next) => {
  try {
    const schema = z.object({
      guestIdLast4: z.string().optional(),
      managerOverride: z.boolean().optional(),
      overrideReason: z.string().optional(),
      actor: z.string().optional(),
    });
    const parsed = schema.parse(req.body ?? {});
    const reservation = store.checkIn(req.params.id, parsed);
    res.json({ reservation, snapshot: store.getSnapshot() });
  } catch (err) {
    next(err);
  }
});

app.post('/api/stays/:id/room-move', (req, res, next) => {
  try {
    const schema = z.object({
      targetRoomId: z.string().min(1),
      reason: z.string().min(2),
      actor: z.string().optional(),
    });
    const parsed = schema.parse(req.body);
    const reservation = store.moveRoom(req.params.id, parsed.targetRoomId, parsed.reason, parsed.actor);
    res.json({ reservation, snapshot: store.getSnapshot() });
  } catch (err) {
    next(err);
  }
});

app.post('/api/stays/:id/check-out', (req, res, next) => {
  try {
    const schema = z.object({
      managerOverride: z.boolean().optional(),
      overrideReason: z.string().optional(),
      actor: z.string().optional(),
    });
    const parsed = schema.parse(req.body ?? {});
    const reservation = store.checkOut(req.params.id, parsed);
    res.json({ reservation, snapshot: store.getSnapshot() });
  } catch (err) {
    next(err);
  }
});

// Folios & Cashiering
app.post('/api/folios/:id/charges', (req, res, next) => {
  try {
    const schema = z.object({
      descriptionEn: z.string().min(2),
      descriptionAr: z.string().optional(),
      amountMinor: z.number().int().positive(),
      type: z.enum(['room_night', 'service_charge', 'tax', 'adjustment']).optional(),
      actor: z.string().optional(),
    });
    const parsed = schema.parse(req.body);
    const folio = store.addFolioCharge(req.params.id, parsed);
    res.json({ folio, snapshot: store.getSnapshot() });
  } catch (err) {
    next(err);
  }
});

app.post('/api/folios/:id/charges/:chargeId/reverse', (req, res, next) => {
  try {
    const schema = z.object({
      reason: z.string().min(2),
      actor: z.string().optional(),
    });
    const parsed = schema.parse(req.body);
    const folio = store.reverseFolioCharge(req.params.id, req.params.chargeId, parsed.reason, parsed.actor);
    res.json({ folio, snapshot: store.getSnapshot() });
  } catch (err) {
    next(err);
  }
});

app.post('/api/folios/:id/payments', (req, res, next) => {
  try {
    const schema = z.object({
      method: z.enum(['cash', 'pos_card', 'bank_transfer', 'corporate_payer']),
      amountMinor: z.number().int().positive(),
      payerName: z.string().min(2),
      referenceNumber: z.string().optional().default(''),
      actor: z.string().optional(),
    });
    const parsed = schema.parse(req.body);
    const folio = store.recordPayment(req.params.id, parsed);
    res.json({ folio, snapshot: store.getSnapshot() });
  } catch (err) {
    next(err);
  }
});

app.post('/api/folios/:id/payments/:paymentId/verify', (req, res, next) => {
  try {
    const folio = store.verifyTransfer(req.params.id, req.params.paymentId, req.body?.actor);
    res.json({ folio, snapshot: store.getSnapshot() });
  } catch (err) {
    next(err);
  }
});

app.post('/api/cashier-shifts/open', (req, res, next) => {
  try {
    const schema = z.object({
      propertyId: z.string().min(1),
      cashierName: z.string().min(2),
      openingFloatMinor: z.number().int().min(0),
    });
    const parsed = schema.parse(req.body);
    const shift = store.openCashierShift(parsed.propertyId, parsed.cashierName, parsed.openingFloatMinor);
    res.status(201).json({ shift, snapshot: store.getSnapshot() });
  } catch (err) {
    next(err);
  }
});

app.post('/api/cashier-shifts/:id/close', (req, res, next) => {
  try {
    const schema = z.object({
      countedCashMinor: z.number().int().min(0),
      varianceNote: z.string().optional().default(''),
      actor: z.string().optional(),
    });
    const parsed = schema.parse(req.body);
    const shift = store.closeCashierShift(req.params.id, parsed.countedCashMinor, parsed.varianceNote, parsed.actor);
    res.json({ shift, snapshot: store.getSnapshot() });
  } catch (err) {
    next(err);
  }
});

// Rooms, Housekeeping & Maintenance
app.patch('/api/rooms/:id/inventory', (req, res, next) => {
  try {
    const schema = z.object({
      inventoryStatus: z.enum(['active', 'closed', 'out_of_service']),
      reason: z.string().optional().default(''),
      actor: z.string().optional(),
    });
    const parsed = schema.parse(req.body);
    const room = store.updateRoomInventory(req.params.id, parsed.inventoryStatus, parsed.reason, parsed.actor);
    res.json({ room, snapshot: store.getSnapshot() });
  } catch (err) {
    next(err);
  }
});

app.patch('/api/housekeeping/:id', (req, res, next) => {
  try {
    const schema = z.object({
      status: z.enum(['pending', 'in_progress', 'inspection', 'clean', 'reclean_required']),
      assigneeName: z.string().optional(),
    });
    const parsed = schema.parse(req.body);
    const task = store.updateHousekeepingTask(req.params.id, parsed.status, parsed.assigneeName);
    res.json({ task, snapshot: store.getSnapshot() });
  } catch (err) {
    next(err);
  }
});

app.post('/api/maintenance', (req, res, next) => {
  try {
    const schema = z.object({
      propertyId: z.string().min(1),
      roomId: z.string().nullable(),
      titleEn: z.string().min(3),
      titleAr: z.string().optional(),
      severity: z.enum(['low', 'medium', 'high', 'urgent']),
      assigneeName: z.string().optional(),
      originTaskId: z.string().nullable().optional(),
    });
    const parsed = schema.parse(req.body);
    const workOrder = store.createMaintenanceOrder(parsed);
    res.status(201).json({ workOrder, snapshot: store.getSnapshot() });
  } catch (err) {
    next(err);
  }
});

app.patch('/api/maintenance/:id', (req, res, next) => {
  try {
    const schema = z.object({
      status: z.enum(['reported', 'in_progress', 'resolved', 'cancelled']),
    });
    const parsed = schema.parse(req.body);
    const workOrder = store.updateMaintenanceOrder(req.params.id, parsed.status);
    res.json({ workOrder, snapshot: store.getSnapshot() });
  } catch (err) {
    next(err);
  }
});

// Guest Service Requests (QR Portal & Queue)
app.post('/api/guest-requests', (req, res, next) => {
  try {
    const schema = z.object({
      reservationId: z.string().min(1),
      serviceItemId: z.string().min(1),
      notes: z.string().optional().default(''),
    });
    const parsed = schema.parse(req.body);
    const request = store.createGuestServiceRequest(parsed);
    res.status(201).json({ request, snapshot: store.getSnapshot() });
  } catch (err) {
    next(err);
  }
});

app.patch('/api/guest-requests/:id', (req, res, next) => {
  try {
    const schema = z.object({
      status: z.enum(['new', 'accepted', 'in_progress', 'completed', 'rejected', 'cancelled']),
      postToFolio: z.boolean().optional().default(false),
      actor: z.string().optional(),
    });
    const parsed = schema.parse(req.body);
    const request = store.updateGuestServiceRequest(req.params.id, parsed.status, parsed.postToFolio, parsed.actor);
    res.json({ request, snapshot: store.getSnapshot() });
  } catch (err) {
    next(err);
  }
});

// Platform Super Admin Control Plane
app.patch('/api/platform/control', (req, res, next) => {
  try {
    const schema = z.object({
      trialStatus: z.enum(['active_trial', 'grace_period', 'waived_rollout', 'active_contract']),
      maxProperties: z.number().int().min(1).max(500),
      maxRooms: z.number().int().min(10).max(50000),
      overrideReason: z.string().min(3),
    });
    const parsed = schema.parse(req.body);
    const tenantControl = store.updatePlatformControl(parsed);
    res.json({ tenantControl, snapshot: store.getSnapshot() });
  } catch (err) {
    next(err);
  }
});

app.use(handleError);

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Diyafa Cloud server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
