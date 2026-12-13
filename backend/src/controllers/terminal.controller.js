import { listTerminals } from '../services/terminal.services.js';
import { ApiResponse } from '../utils/api-response.js';
import { asyncHandler } from '../utils/async-handler.js';

const listTerminalHandler = asyncHandler(async (req, res) => {
  const terminals = await listTerminals();

  return res.status(200).json(new ApiResponse(200, { terminals: terminals }));
});

export { listTerminalHandler };
