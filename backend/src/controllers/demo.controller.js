import { asyncHandler } from '../utils/async-handler.js';
import { ApiError } from '../utils/api-error.js';
import { ApiResponse } from '../utils/api-response.js';
import { cookieOptions } from '../utils/cookieOptions.js';
import { DEMO_ROLES, demoLoginAs } from '../demo/demoLogin.js';
import { getDeliveryCodeHint } from '../demo/demoHints.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const demoLogin = asyncHandler(async (req, res) => {
  const { role } = req.body;
  if (!DEMO_ROLES.includes(role)) throw new ApiError(400, 'Pick shipper, lsp or admin');

  const { accessToken, refreshToken, user } = await demoLoginAs(role);
  return res
    .status(200)
    .cookie('accessToken', accessToken, { ...cookieOptions })
    .cookie('refreshToken', refreshToken, { ...cookieOptions })
    .json(new ApiResponse(200, { user, accessToken, refreshToken }, 'Demo session started'));
});

export const demoDeliveryHint = asyncHandler(async (req, res) => {
  const { bookingId } = req.params;
  if (!UUID.test(bookingId)) throw new ApiError(404, 'Not found');
  const data = await getDeliveryCodeHint(bookingId, req.user.id);
  return res.status(200).json(new ApiResponse(200, data, 'Demo hint'));
});
