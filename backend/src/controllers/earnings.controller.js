import { getLspEarnings } from '../services/earnings.services.js';
import { asyncHandler } from '../utils/async-handler.js';
import { ApiResponse } from '../utils/api-response.js';

const getMyEarningsHandler = asyncHandler(async (req, res) => {
  const data = await getLspEarnings(req.user.id);
  return res.status(200).json(new ApiResponse(200, data, 'Earnings fetched'));
});

export { getMyEarningsHandler };
