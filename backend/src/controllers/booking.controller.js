import {
  getBooking,
  getContainerForBooking,
  listBookings,
  releaseHold,
  payBooking,
  confirmDelivery,
} from '../services/booking.services.js';
import { ApiError } from '../utils/api-error.js';
import { ApiResponse } from '../utils/api-response.js';
import { asyncHandler } from '../utils/async-handler.js';
import { createHold } from '../services/booking.services.js';
import { emitBookingUpdated } from '../../socket/emmiter.js';

const getBookingInfo = asyncHandler(async (req, res) => {
  const containerId = req.params.containerId;

  const user = req.user;

  if (!containerId) {
    throw new ApiError(404, 'Container not found');
  }

  if (!user) {
    throw new ApiError(404, 'user not found');
  }

  const data = await getContainerForBooking(user, containerId);

  res.status(200).json(
    new ApiResponse(200, {
      data,
    }),
  );
});

const createHoldHandler = asyncHandler(async (req, res) => {
  const userId = req.user?.id;
  const data = req.body;

  if (!userId) {
    throw new ApiError(404, 'User not found');
  }

  if (!data) {
    throw new ApiError(404, 'Invalid req');
  }

  const result = await createHold(userId, data);

  res.status(200).json(
    new ApiResponse(200, {
      result,
    }),
  );
});

const releaseHoldHandler = asyncHandler(async (req, res) => {
  const bookingId = req.params?.id;
  if (!bookingId) {
    throw new ApiError(404, 'Invalid booking');
  }
  const result = await releaseHold(req.user.id, bookingId);

  emitBookingUpdated(bookingId);
  res.status(200).json(
    new ApiResponse(200, {
      result,
    }),
  );
});

const getBookingHandler = asyncHandler(async (req, res) => {
  const bookingId = req.params.id;

  if (!bookingId) {
    throw new ApiError(404, 'Invalid booking');
  }
  const result = await getBooking(req.user, bookingId);

  res.status(200).json(
    new ApiResponse(200, {
      result,
    }),
  );
});

const listBookingHandler = asyncHandler(async (req, res) => {
  const result = await listBookings(req.user);
  res.status(200).json(
    new ApiResponse(200, {
      result,
    }),
  );
});

const payBookingHandler = asyncHandler(async (req, res) => {
  const booking = await payBooking({
    bookingId: req.params.id,
    shipperId: req.user.id,
  });

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { id: booking.id, status: booking.status, confirmedAt: booking.confirmedAt },
        'Payment successful',
      ),
    );
});

const confirmDeliveryHandler = asyncHandler(async (req, res) => {
  const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
  if (!/^\d{6}$/.test(code)) {
    throw new ApiError(400, 'Enter the 6-digit code.', 'VALIDATION_ERROR', {
      code: 'Enter the 6-digit code.',
    });
  }

  const result = await confirmDelivery({
    bookingId: req.params.id,
    lspUserId: req.user.id,
    code,
  });

  res.status(200).json(new ApiResponse(200, result, 'Delivered'));
});

export {
  getBookingInfo,
  createHoldHandler,
  releaseHoldHandler,
  getBookingHandler,
  listBookingHandler,
  payBookingHandler,
  confirmDeliveryHandler,
};
